import assert from 'node:assert/strict'
import { appendFileSync } from 'node:fs'
import { after, before, beforeEach, describe, it } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

import * as playwright from 'playwright'

import { crop, decodePng, diffRatio } from './lib/png.mjs'

// WebGL2 굴절 경로 (src/webgl/). Safari·Firefox에서는 auto가 이 경로를 고르고, Chromium에서는 mode: 'webgl'로 시킨다.
// 엔진이 헤드리스에서 WebGL2를 그리지 못하면 frost로 물러나는지만 본다.
// 사용: ENGINE=webkit node --test e2e/webgl.test.mjs (Firefox는 헤드리스에서 WebGL을 막는다: HEADED=1과 가상 화면으로)
const ENGINE = process.env.ENGINE ?? 'chromium'
const FIXTURE = pathToFileURL(fileURLToPath(new URL('./fixtures/basic.html', import.meta.url))).href
const MODE = ENGINE === 'chromium' ? 'webgl' : 'auto'

let browser
let context
let page
let draws = false
const errors = []

before(async () => {
  browser = await playwright[ENGINE].launch({
    headless: !process.env.HEADED,
    // Chromium: GPU 없는 기계의 WebGL은 SwiftShader로 (Chrome 137부터 명시해야 한다)
    ...(ENGINE === 'chromium' ? { args: ['--enable-unsafe-swiftshader'] } : {}),
    // Firefox: 소프트웨어 GL도 막지 않게
    ...(ENGINE === 'firefox' ? { firefoxUserPrefs: { 'webgl.force-enabled': true } } : {}),
  })
})
after(async () => browser?.close())

async function open(options = {}) {
  await context?.close()
  context = await browser.newContext({ viewport: { width: 520, height: 520 }, ...options })
  page = await context.newPage()
  errors.length = 0
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(FIXTURE)
  draws = await page.evaluate(() => {
    const gl = new OffscreenCanvas(4, 4).getContext('webgl2')
    if (!gl) return false
    gl.clearColor(0, 1, 0, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    const px = new Uint8Array(4)
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
    return px[1] === 255
  })
}

const shot = async (clip) => {
  const dpr = await page.evaluate(() => devicePixelRatio)
  return crop(decodePng(await page.screenshot()), clip.x * dpr, clip.y * dpr, clip.width * dpr, clip.height * dpr)
}

// #g 는 (40,40) 240×120, bevel 24
const RIM = { x: 40, y: 80, width: 24, height: 40 }
const CENTRE = { x: 120, y: 80, width: 80, height: 40 }

const attach = (options = {}) =>
  page.evaluate(
    async ([mode, extra]) => {
      const g = document.getElementById('g')
      const handle = TobiGlass.attachGlass(g, { mode, ...extra })
      const sync = handle.mode
      await handle.ready
      // 첫 그림이 화면에 오를 때까지 두 프레임
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      return { sync, mode: handle.mode, canvas: !!g.querySelector(':scope > canvas[data-tobiglass-canvas]'), filter: g.style.backdropFilter }
    },
    [MODE, options],
  )

describe(`WebGL2 refraction in ${ENGINE}`, () => {
  beforeEach(() => open())

  it('bends the backdrop at the rim and keeps the centre', async () => {
    const line = `${ENGINE} ${browser.version()}: WebGL2 ${draws ? 'draws' : 'does not draw'} for the glass path`
    console.log(line)
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `- ${line}\n`)
    const [rim, centre] = [await shot(RIM), await shot(CENTRE)]
    const result = await attach()
    assert.equal(result.sync, 'frost', 'the WebGL path loads after attach; until then the glass is frost')
    if (!draws) {
      assert.equal(result.mode, 'frost')
      assert.equal(result.canvas, false)
      return
    }
    assert.deepEqual(result, { sync: 'frost', mode: 'webgl', canvas: true, filter: 'none' })
    const moved = diffRatio(rim, await shot(RIM))
    if (moved <= 0.25) {
      // 진단: 유리 캔버스에 실제로 무엇이 들어 있는지
      const seen = await page.evaluate(() => {
        const canvas = document.querySelector('#g > canvas[data-tobiglass-canvas]')
        const c = document.createElement('canvas')
        c.width = canvas.width
        c.height = canvas.height
        const ctx = c.getContext('2d')
        ctx.drawImage(canvas, 0, 0)
        const data = ctx.getImageData(0, 0, c.width, c.height).data
        let opaque = 0
        for (let i = 3; i < data.length; i += 4) if (data[i] > 0) opaque++
        const style = getComputedStyle(canvas)
        return { width: canvas.width, height: canvas.height, opaque: opaque / (data.length / 4), display: style.display, z: style.zIndex, box: canvas.getBoundingClientRect().toJSON() }
      })
      console.log('glass canvas:', JSON.stringify(seen))
    }
    const kept = diffRatio(centre, await shot(CENTRE))
    assert.ok(moved > 0.25, `rim pixels should move (${moved})`)
    // 가운데는 다시 그린 페이지 그림 그대로다: 줄무늬 가장자리의 안티에일리어싱만 다를 수 있다
    assert.ok(kept < 0.04, `centre should match the page (${kept})`)
    // 비용: 페이지를 바꿔 한 번 더 찍게 하고 그 시간을 적는다
    const cost = await page.evaluate(async () => {
      const m = globalThis.TobiGlassWebGL
      const runs = []
      for (let i = 0; i < 5; i++) {
        document.body.style.backgroundPosition = `${i + 1}px 0`
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
        await new Promise((r) => setTimeout(r, 30))
        runs.push(m.stats())
      }
      document.body.style.backgroundPosition = ''
      return runs
    })
    if (cost[0]) {
      const med = (k) => cost.map((c) => c[k]).sort((a, b) => a - b)[2]
      const line = `${ENGINE} ${browser.version()} WebGL path: capture ${med('capture').toFixed(2)} ms for ${(cost[0].pixels / 1e3).toFixed(0)}k page pixels, draw ${med('draw').toFixed(2)} ms for ${cost[0].glasses} glass (median of 5)`
      console.log(line)
      if (process.env.GITHUB_ACTIONS) console.log(`::notice title=WebGL cost::${line}`)
    }
    assert.deepEqual(errors, [])
  })

  it('bends at device pixel ratio 2 as well', async (t) => {
    await open({ deviceScaleFactor: 2 })
    if (!draws) return t.skip('no WebGL2')
    const [rim, centre] = [await shot(RIM), await shot(CENTRE)]
    assert.equal((await attach()).mode, 'webgl')
    assert.ok(diffRatio(rim, await shot(RIM)) > 0.25)
    assert.ok(diffRatio(centre, await shot(CENTRE)) < 0.04)
  })

  it('follows a change behind the glass', async (t) => {
    if (!draws) return t.skip('no WebGL2')
    await attach()
    await page.evaluate(() => (document.body.style.background = 'rgb(0, 128, 0)'))
    await page.waitForTimeout(250)
    const centre = await shot(CENTRE)
    const [r, g, b] = centre.data
    assert.ok(r < 30 && g > 100 && g < 160 && b < 30, `centre should show the new background, got ${r},${g},${b}`)
  })

  it('keeps tint and rim light on top of the bent picture', async (t) => {
    if (!draws) return t.skip('no WebGL2')
    await page.evaluate(() => {
      const g = document.getElementById('g')
      g.classList.remove('bare')
      g.style.setProperty('--glass-tint', 'rgb(0 0 0 / 0.5)')
    })
    const before = await shot(CENTRE)
    await attach({ specular: 1 })
    const after = await shot(CENTRE)
    // 반투명 검정 틴트: 가운데가 어두워진다
    const lum = (img) => img.data.reduce((sum, v, i) => (i % 4 === 3 ? sum : sum + v), 0) / (img.width * img.height * 3)
    assert.ok(lum(after) < lum(before) * 0.7, `tint should darken the centre (${lum(before)} → ${lum(after)})`)
  })

  it('goes back to the page exactly when destroyed', async (t) => {
    if (!draws) return t.skip('no WebGL2')
    const area = { x: 20, y: 20, width: 280, height: 160 }
    const before = await shot(area)
    await attach()
    const state = await page.evaluate(() => {
      const g = document.getElementById('g')
      TobiGlass.glassOf(g).destroy()
      return { canvas: !!g.querySelector('canvas'), position: g.style.position, isolation: g.style.isolation, attr: g.hasAttribute('data-tobiglass') }
    })
    assert.deepEqual(state, { canvas: false, position: '', isolation: '', attr: false })
    await page.waitForTimeout(100)
    assert.equal(diffRatio(before, await shot(area)), 0)
  })

  const frames = (n = 2) => page.evaluate((n) => new Promise((r) => { const step = (i) => (i ? requestAnimationFrame(() => step(i - 1)) : r()); step(n) }), n)
  const counts = () => page.evaluate(() => { const s = globalThis.TobiGlassWebGL.stats(); return { captures: s.captures, draws: s.draws, ticks: s.ticks } })
  const tall = async (position) => {
    await page.evaluate((position) => {
      document.body.style.height = '3000px'
      document.documentElement.style.height = 'auto'
      document.getElementById('controls').remove()
      document.getElementById('g').style.position = position
    }, position)
    await attach()
    await frames(3)
  }

  it('does not capture again when the page scrolls with the glass', async (t) => {
    if (!draws) return t.skip('no WebGL2')
    await tall('absolute')
    const before = await counts()
    for (const y of [20, 40, 60, 80]) {
      await page.evaluate((y) => scrollTo(0, y), y)
      await frames()
    }
    const after = await counts()
    assert.equal(after.captures, before.captures, 'a document scroll moves the picture')
    assert.equal(after.draws, before.draws, 'glass that scrolls with the page keeps its picture')
  })

  it('moves the picture under fixed glass and captures once ahead', async (t) => {
    if (!draws) return t.skip('no WebGL2')
    await tall('fixed')
    const before = await counts()
    for (let y = 30; y <= 300; y += 30) {
      await page.evaluate((y) => scrollTo(0, y), y)
      await frames()
    }
    const after = await counts()
    // 첫 스크롤에서 아래로 화면 하나만큼 더 찍고, 나머지는 그림을 옮기기만 한다
    assert.equal(after.captures - before.captures, 1, `captures while scrolling ${JSON.stringify([before, after])}`)
    assert.ok(after.draws - before.draws >= 9, 'fixed glass draws again as the page moves under it')
    // 옮긴 그림이 새로 찍은 그림과 같다
    const moved = await shot(CENTRE)
    await page.evaluate(() => (document.body.style.backgroundPositionX = '0px'))
    await frames(3)
    assert.equal((await counts()).captures - after.captures, 1)
    const fresh = await shot(CENTRE)
    assert.ok(diffRatio(moved, fresh) < 0.04, `moved picture should match a fresh one (${diffRatio(moved, fresh)})`)
  })

  it('stops its frame loop when nothing changes', async (t) => {
    if (!draws) return t.skip('no WebGL2')
    await attach()
    await page.waitForTimeout(200)
    const before = await counts()
    await page.waitForTimeout(400)
    assert.deepEqual(await counts(), before)
  })

  it('follows setRefractionBackend', async () => {
    const result = await page.evaluate(async () => {
      const g = document.getElementById('g')
      const settle = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      TobiGlass.setRefractionBackend('frost')
      const handle = TobiGlass.attachGlass(g)
      await settle()
      const frost = { mode: handle.mode, backend: TobiGlass.refractionBackend(), canvas: !!g.querySelector('canvas') }
      TobiGlass.setRefractionBackend('webgl')
      await settle()
      await handle.ready
      await settle()
      await new Promise((r) => setTimeout(r, 300))
      const webgl = { mode: handle.mode, backend: TobiGlass.refractionBackend() }
      TobiGlass.setRefractionBackend('auto')
      return { frost, webgl }
    })
    // Chromium은 frost 설정에서도 자기 굴절을 쓴다: WebGL 경로만 꺼진다
    assert.equal(result.frost.mode, ENGINE === 'chromium' ? 'refract' : 'frost')
    assert.equal(result.frost.canvas, false)
    assert.equal(result.frost.backend, 'frost')
    assert.equal(result.webgl.backend, 'webgl')
    if (draws) assert.equal(result.webgl.mode, 'webgl')
  })

  it('never loads the WebGL file when the script says data-webgl="off"', async () => {
    const src = new URL('../dist/tobiglass.global.js', FIXTURE).href
    await page.setContent(`<!doctype html><body style="margin:0;background:repeating-linear-gradient(45deg,red 0 10px,#fff 10px 20px)"><div id="g" style="position:absolute;left:40px;top:40px;width:240px;height:120px;border-radius:40px"></div><script src="${src}" data-webgl="off"></script></body>`)
    const result = await page.evaluate(async () => {
      const handle = TobiGlass.attachGlass(document.getElementById('g'))
      await new Promise((r) => setTimeout(r, 300))
      return { backend: TobiGlass.refractionBackend(), mode: handle.mode, loaded: 'TobiGlassWebGL' in globalThis, scripts: document.scripts.length }
    })
    assert.equal(result.backend, 'frost')
    assert.equal(result.loaded, false)
    assert.equal(result.scripts, 1)
    assert.equal(result.mode, ENGINE === 'chromium' ? 'refract' : 'frost')
  })

  it('stays off the WebGL path in forced colours', async () => {
    await page.emulateMedia({ forcedColors: 'active' })
    const result = await attach()
    assert.notEqual(result.mode, 'webgl')
    assert.equal(result.canvas, false)
  })
})
