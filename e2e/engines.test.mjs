import assert from 'node:assert/strict'
import { appendFileSync } from 'node:fs'
import { after, before, describe, it } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

import * as playwright from 'playwright'

// Chromium 밖의 엔진(WebKit, Firefox)에서 본다: 오류 없이 뜨고, frost로 물러나고, 컨트롤이 동작하는지.
// WebGL2가 헤드리스에서 되는지도 재서 CI 요약에 적는다 (2단계 WebGL 경로의 전제). 이건 실패로 치지 않는다.
// 사용: ENGINE=webkit node --test e2e/engines.test.mjs
const ENGINE = process.env.ENGINE ?? 'webkit'
const FIXTURE = pathToFileURL(fileURLToPath(new URL('./fixtures/basic.html', import.meta.url))).href

let browser
let page
const errors = []

before(async () => {
  browser = await playwright[ENGINE].launch()
  page = await (await browser.newContext({ viewport: { width: 520, height: 520 } })).newPage()
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(FIXTURE)
  await page.waitForTimeout(500)
})
after(async () => browser?.close())

describe(`${ENGINE}`, () => {
  it('loads the global bundle without errors', () => {
    assert.deepEqual(errors, [])
  })

  it('is not taken for an engine that bends, and glass falls back to frost', async () => {
    const result = await page.evaluate(() => ({ refract: TobiGlass.supportsRefraction(), mode: TobiGlass.attachGlass(document.getElementById('g')).mode }))
    assert.equal(result.refract, false)
    assert.equal(result.mode, 'frost')
  })

  it('a switch toggles by click and keyboard and reaches the form', async () => {
    const form = () => page.evaluate(() => new URLSearchParams(new FormData(document.getElementById('controls'))).toString())
    assert.doesNotMatch(await form(), /wifi=/)
    // 실패하면 무슨 이벤트가 어디로 갔는지 함께 보여 준다
    await page.evaluate(() => {
      window.trace = []
      for (const type of ['pointerdown', 'pointerup', 'click', 'change'])
        document.addEventListener(type, (e) => trace.push(`${type}:${e.target.id || e.target.tagName}:${e.isTrusted}:${document.getElementById('sw').getAttribute('aria-checked')}`), true)
    })
    await page.click('#sw')
    assert.equal(await page.getAttribute('#sw', 'aria-checked'), 'true', String(await page.evaluate(() => trace.join(' '))))
    assert.match(await form(), /wifi=on/)
    await page.focus('#sw')
    await page.keyboard.press('Space')
    assert.equal(await page.getAttribute('#sw', 'aria-checked'), 'false')
    // 라벨 밖에서 스크립트가 연달아 부른 click()은 걸러지지 않는다
    assert.equal(await page.evaluate(() => { const s = document.getElementById('sw'); s.click(); s.click(); return s.checked }), false)
  })

  it('reports whether headless WebGL2 can draw', async () => {
    const probe = await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 4
      const gl = canvas.getContext('webgl2')
      if (!gl) return { webgl2: false }
      gl.clearColor(0, 1, 0, 1)
      gl.clear(gl.COLOR_BUFFER_BIT)
      const px = new Uint8Array(4)
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      return {
        webgl2: true,
        draws: px[0] === 0 && px[1] === 255 && px[2] === 0,
        renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        maxTexture: gl.getParameter(gl.MAX_TEXTURE_SIZE),
      }
    })
    const line = `${ENGINE} ${browser.version()}: WebGL2 ${probe.webgl2 ? (probe.draws ? 'draws' : 'context but no pixels') : 'unavailable'}${probe.renderer ? ` (${probe.renderer}, max texture ${probe.maxTexture})` : ''}`
    console.log(line)
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `- ${line}\n`)
    if (process.env.GITHUB_ACTIONS) console.log(`::notice title=Headless WebGL2::${line}`)
  })
})
