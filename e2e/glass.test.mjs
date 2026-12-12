import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { chromium } from 'playwright'

import { findDeadControls } from './lib/dead.mjs'
import { crop, decodePng, diffRatio } from './lib/png.mjs'

const url = (path) => pathToFileURL(fileURLToPath(new URL(path, import.meta.url))).href
const FIXTURE = url('./fixtures/basic.html')

let browser
let context
let page
const errors = []

before(async () => {
  browser = await chromium.launch()
})
after(async () => {
  await browser?.close()
})

async function open(target = FIXTURE, options = {}) {
  await context?.close()
  context = await browser.newContext({ viewport: { width: 520, height: 520 }, ...options })
  page = await context.newPage()
  errors.length = 0
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto(target)
}

const settle = () => page.waitForTimeout(700)
// 전체 화면을 찍어 잘라 낸다: 헤드리스 Chromium의 clip 캡처는 DPR > 1에서 참조 backdrop 필터를 빠뜨린다
const shot = async (clip) => {
  const dpr = await page.evaluate(() => devicePixelRatio)
  return crop(decodePng(await page.screenshot()), clip.x * dpr, clip.y * dpr, clip.width * dpr, clip.height * dpr)
}
// 그림이 멈출 때까지 찍는다: 두 번 연달아 같은 그림
const steady = async (clip) => {
  let last = await shot(clip)
  for (let i = 0; i < 10; i++) {
    await page.waitForTimeout(100)
    const next = await shot(clip)
    if (diffRatio(last, next, 0) === 0) return next
    last = next
  }
  return last
}
const formData = () => page.evaluate(() => new URLSearchParams(new FormData(document.getElementById('controls'))).toString())

// #g 는 (40,40) 240×120, bevel 24
const BEVEL = 24
const RIM = { x: 40, y: 80, width: 24, height: 40 }
const CENTRE = { x: 120, y: 80, width: 80, height: 40 }

describe('refraction', () => {
  beforeEach(() => open())

  it('bends the backdrop at the rim and leaves the centre untouched', async () => {
    const [rimBefore, centreBefore] = [await shot(RIM), await shot(CENTRE)]
    const mode = await page.evaluate(() => TobiGlass.attachGlass(document.getElementById('g')).mode)
    assert.equal(mode, 'refract')
    await page.waitForTimeout(150)
    assert.ok(diffRatio(rimBefore, await shot(RIM)) > 0.25, 'rim pixels should move')
    assert.equal(diffRatio(centreBefore, await shot(CENTRE)), 0, 'centre should be identical')
    assert.deepEqual(errors, [])
  })

  it('bends at device pixel ratio 2 as well', async () => {
    await open(FIXTURE, { deviceScaleFactor: 2 })
    const before = await shot(RIM)
    const centre = await shot(CENTRE)
    await page.evaluate(() => TobiGlass.attachGlass(document.getElementById('g')))
    await page.waitForTimeout(150)
    assert.ok(diffRatio(before, await shot(RIM)) > 0.25)
    assert.equal(diffRatio(centre, await shot(CENTRE)), 0)
  })

  it('bends more with more depth', async () => {
    const before = await shot(RIM)
    await page.evaluate(() => TobiGlass.attachGlass(document.getElementById('g'), { depth: 6 }))
    await page.waitForTimeout(150)
    const shallow = diffRatio(before, await shot(RIM))
    await page.evaluate(() => TobiGlass.glassOf(document.getElementById('g')).update({ depth: 80 }))
    await page.waitForTimeout(150)
    const deep = diffRatio(before, await shot(RIM))
    assert.ok(deep > shallow, `deep ${deep} should exceed shallow ${shallow}`)
  })

  // 필터는 배경이 움직이거나 스크롤할 때 프레임마다 다시 돈다: 굽는 띠에서만 계산하고, 화소는 전체 면에서 계산한 것과 같아야 한다
  // 배율 1.5, 1.25: 띠의 끝이 기기 화소 사이에 걸려도 이음매가 없어야 한다 (아래에 허용하는 바깥 끝 화소 몇 개를 적었다)
  for (const [name, options, deviceScaleFactor] of [['plain', {}, 1], ['dispersion', { dispersion: 0.2 }, 1], ['plain', {}, 1.5], ['dispersion', { dispersion: 0.2 }, 1.5], ['dispersion', { dispersion: 0.2 }, 1.25], ['translucent', {}, 1], ['translucent', {}, 1.5]]) {
    it(`refracts only in the rim band, with the same pixels as a full-size filter (${name}, dpr ${deviceScaleFactor})`, async () => {
      if (deviceScaleFactor !== 1) await open(FIXTURE, { deviceScaleFactor })
      const box = { x: 40, y: 40, width: 400, height: 300 }
      const info = await page.evaluate(async ([options, box, translucent]) => {
        const g = document.getElementById('g')
        if (translucent) {
          // 반투명 배경: 불투명도가 1보다 작은 부모가 backdrop root가 되어 배경이 반투명해진다. 띠가 겹쳐 두 번 그려지면 선이 보인다
          document.body.style.background = '#000'
          const wrap = document.createElement('div')
          wrap.style.cssText = 'position:absolute;inset:0;opacity:0.99;background:repeating-linear-gradient(45deg,rgba(225,29,72,.5) 0 10px,rgba(255,255,255,.5) 10px 20px,rgba(37,99,235,.5) 20px 30px)'
          document.body.appendChild(wrap)
          wrap.appendChild(g)
        }
        g.style.width = box.width + 'px'
        g.style.height = box.height + 'px'
        const handle = TobiGlass.attachGlass(g, options)
        await handle.ready
        const id = /#([\w-]+)/.exec(g.style.backdropFilter)[1]
        const live = document.getElementById(id)
        const full = box.width * box.height
        // 띠는 필터 영역 밖까지 늘어나므로 면 안에 든 넓이만 센다
        const clip = (a, n, size) => Math.max(0, Math.min(a + n, size) - Math.max(a, 0))
        const area = (n) => (n.hasAttribute('width') ? clip(+n.getAttribute('x'), +n.getAttribute('width'), box.width) * clip(+n.getAttribute('y'), +n.getAttribute('height'), box.height) : full)
        const displaced = [...live.querySelectorAll('feDisplacementMap')].reduce((sum, n) => sum + area(n), 0)
        const scales = [...new Set([...live.querySelectorAll('feDisplacementMap')].map((n) => +n.getAttribute('scale')))]
        // 같은 조각으로 예전처럼 전체 면의 맵을 짓고(중립 바탕 + 조각), 전체 면에서 한 번 굽힌다
        const NS = 'http://www.w3.org/2000/svg'
        const make = (tag, attrs) => {
          const n = document.createElementNS(NS, tag)
          for (const k in attrs) n.setAttribute(k, attrs[k])
          return n
        }
        const ref = make('filter', { id: 'ref', x: 0, y: 0, width: box.width, height: box.height, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })
        ref.appendChild(make('feFlood', { 'flood-color': 'rgb(128,128,128)', 'flood-opacity': 1, result: 'flat' }))
        const merge = make('feMerge', { result: 'map' })
        merge.appendChild(make('feMergeNode', { in: 'flat' }))
        live.querySelectorAll('feImage').forEach((image, i) => {
          const copy = image.cloneNode()
          copy.setAttribute('result', 'i' + i)
          ref.appendChild(copy)
          merge.appendChild(make('feMergeNode', { in: 'i' + i }))
        })
        ref.appendChild(merge)
        const displace = (scale, result) => ref.appendChild(make('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', scale, xChannelSelector: 'R', yChannelSelector: 'G', result }))
        if (scales.length === 1) displace(scales[0], 'out')
        else {
          ;['r', 'g', 'b'].forEach((c, row) => {
            displace(scales[row], c + '0')
            const values = [0, 1, 2].map((r) => (r === row ? ['1 0 0 0 0', '0 1 0 0 0', '0 0 1 0 0'][r] : '0 0 0 0 0')).join(' ')
            ref.appendChild(make('feColorMatrix', { in: c + '0', type: 'matrix', values: values + ' 0 0 0 1 0', result: c }))
          })
          ref.appendChild(make('feBlend', { in: 'r', in2: 'g', mode: 'screen', result: 'rg' }))
          ref.appendChild(make('feBlend', { in: 'rg', in2: 'b', mode: 'screen' }))
        }
        live.parentNode.appendChild(ref)
        // 복사한 조각(data URL)도 다 풀린 뒤에 찍는다
        await Promise.all([...ref.querySelectorAll('feImage')].map((n) => Object.assign(new Image(), { src: n.getAttribute('href') }).decode()))
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
        const centre = live.querySelector('feOffset')
        return { displaced, full, centre: centre && ['x', 'y', 'width', 'height'].map((k) => centre.getAttribute(k)).join(','), scales: scales.length, chain: g.style.backdropFilter, refChain: g.style.backdropFilter.replace('#' + id, '#ref') }
      }, [options, box, name === 'translucent'])
      assert.ok(info.centre, 'the filter should bend in bands and copy the centre')
      assert.equal(info.scales, name === 'dispersion' ? 3 : 1)
      assert.ok(info.displaced < 0.6 * info.full * info.scales, `displaced ${info.displaced} of ${info.full * info.scales} pixels`)
      const banded = await steady(box)
      await page.evaluate((chain) => (document.getElementById('g').style.backdropFilter = chain), info.refChain)
      const whole = await steady(box)
      // 어긋난 화소: 자리(CSS px), 바깥 끝에서 잰 거리, 두 값
      const off = []
      for (let i = 0; i < banded.data.length; i += 4) {
        if (![0, 1, 2].some((k) => Math.abs(banded.data[i + k] - whole.data[i + k]) > 24)) continue
        const p = i / 4
        const x = (p % banded.width) / deviceScaleFactor
        const y = Math.floor(p / banded.width) / deviceScaleFactor
        const edge = Math.min(x, y, box.width - x, box.height - y)
        off.push({ edge, text: `(${x.toFixed(2)},${y.toFixed(2)}) ${[...banded.data.subarray(i, i + 4)]} vs ${[...whole.data.subarray(i, i + 4)]}` })
      }
      const report = `centre ${info.centre}: ${off.slice(0, 24).map((o) => o.text).join('; ')}`
      if (Number.isInteger(deviceScaleFactor)) assert.equal(off.length, 0, report)
      else {
        // 배율이 정수가 아니면 Chromium이 잘린 영역에서 맵을 읽는 소수점 정밀도가 달라, 가장 가파르게 굽는 바깥 끝 화소 몇 개가
        // 줄무늬 경계를 반대편으로 넘을 수 있다 (27만 화소 중 수십 개). 이음매는 아니다: 띠와 가운데가 만나는 선 근처와 가운데는 같아야 한다
        assert.ok(off.length <= 0.0005 * banded.width * banded.height, report)
        // 변위는 굽는 폭(bevel 24) 안에서만 있다: 그 밖의 차이는 버그다
        assert.ok(off.every((o) => o.edge < BEVEL), report)
      }
      // 정말 굽었는지: 유리를 떼면 테두리 화소가 달라진다
      await page.evaluate(() => (document.getElementById('g').style.backdropFilter = 'none'))
      await page.waitForTimeout(150)
      assert.ok(diffRatio(banded, await shot(box)) > 0.02)
      assert.deepEqual(errors, [])
      if (name === 'translucent') await open(FIXTURE)
    })
  }

  it('destroy puts the element back exactly as it was', async () => {
    const before = await shot({ x: 20, y: 20, width: 280, height: 160 })
    const state = await page.evaluate(async () => {
      const g = document.getElementById('g')
      g.style.backdropFilter = 'blur(0px)'
      const handle = TobiGlass.attachGlass(g)
      await new Promise((r) => requestAnimationFrame(r))
      handle.destroy()
      return { attr: g.hasAttribute('data-tobiglass'), filter: g.style.backdropFilter, handle: TobiGlass.glassOf(g) === undefined, mode: handle.mode }
    })
    assert.deepEqual(state, { attr: false, filter: 'blur(0px)', handle: true, mode: 'off' })
    await page.waitForTimeout(100)
    assert.equal(diffRatio(before, await shot({ x: 20, y: 20, width: 280, height: 160 })), 0)
  })

  it('glass attached one by one in a loop is drawn together: all reads before any write', async () => {
    const state = await page.evaluate(async () => {
      const host = document.getElementById('host')
      const els = []
      for (let i = 0; i < 30; i++) {
        const el = document.createElement('div')
        el.style.cssText = `position:absolute;left:${i * 3}px;top:200px;width:${70 + i}px;height:40px;border-radius:12px`
        host.appendChild(el)
        els.push(el)
      }
      // 뒤따르는 유리를 읽을 때 이미 다른 유리에 쓴 것이 있으면 레이아웃을 다시 계산한다: 그런 읽기를 센다
      let readsAfterWrite = 0
      const rest = new Set(els.slice(1))
      const desc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth')
      Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
        configurable: true,
        get() {
          if (rest.has(this) && [...rest].some((el) => el.hasAttribute('data-tobiglass'))) readsAfterWrite++
          return desc.get.call(this)
        },
      })
      const handles = els.map((el) => TobiGlass.attachGlass(el))
      const first = els[0].getAttribute('data-tobiglass')
      const drawnInTask = els.filter((el) => el.hasAttribute('data-tobiglass')).length
      await Promise.all(handles.map((h) => h.ready))
      Object.defineProperty(HTMLElement.prototype, 'offsetWidth', desc)
      const drawn = els.filter((el) => el.style.backdropFilter.includes('url(')).length
      handles.forEach((h) => h.destroy())
      return { first, drawnInTask, drawn, readsAfterWrite }
    })
    assert.equal(state.first, 'refract')
    assert.equal(state.drawnInTask, 1)
    assert.equal(state.drawn, 30)
    assert.equal(state.readsAfterWrite, 0)
  })

  it('follows a resize with a filter of the new size', async () => {
    const sizes = await page.evaluate(async () => {
      const g = document.getElementById('g')
      const handle = TobiGlass.attachGlass(g)
      await handle.ready
      const read = () => {
        const id = /#([\w-]+)/.exec(g.style.backdropFilter)[1]
        const f = document.getElementById(id)
        return [f.getAttribute('width'), f.getAttribute('height')]
      }
      const first = read()
      g.style.width = '300px'
      await new Promise((r) => setTimeout(r, 120))
      await handle.ready
      return [first, read()]
    })
    assert.deepEqual(sizes, [['240', '120'], ['300', '120']])
  })

  it('shares one filter between glass of the same shape and frees unused ones', async () => {
    const counts = await page.evaluate(async () => {
      const host = document.getElementById('host')
      const made = []
      for (let i = 0; i < 40; i++) {
        const el = document.createElement('div')
        el.style.cssText = 'position:absolute;left:300px;top:0;width:60px;height:40px;border-radius:12px'
        host.appendChild(el)
        TobiGlass.attachGlass(el)
        made.push(el)
      }
      const shared = document.querySelectorAll('svg[data-tobiglass-defs] filter').length
      // 서로 다른 크기 40개를 만들었다 지운다: 쉬는 필터는 상한을 넘지 않는다
      made.forEach((el, i) => (el.style.width = 60 + i + 'px'))
      await new Promise((r) => setTimeout(r, 150))
      const distinct = document.querySelectorAll('svg[data-tobiglass-defs] filter').length
      made.forEach((el) => TobiGlass.glassOf(el).destroy())
      return { shared, distinct, left: document.querySelectorAll('svg[data-tobiglass-defs] filter').length }
    })
    assert.equal(counts.shared, 1)
    assert.ok(counts.distinct >= 40)
    assert.ok(counts.left <= 24, `idle filters ${counts.left}`)
  })

  it('falls back to frost where the engine cannot bend, and reads --glass-* from CSS', async () => {
    const result = await page.evaluate(() => {
      TobiGlass.setRefractionSupport(false)
      const g = document.getElementById('g')
      g.style.setProperty('--glass-blur', '3')
      const handle = TobiGlass.attachGlass(g)
      return { mode: handle.mode, attr: g.getAttribute('data-tobiglass'), filter: g.style.backdropFilter }
    })
    assert.equal(result.mode, 'frost')
    assert.equal(result.attr, 'frost')
    assert.equal(result.filter, 'blur(10px) saturate(1) brightness(1)')
  })

  it('keeps its filter inside a shadow root', async () => {
    const found = await page.evaluate(() => {
      const root = document.getElementById('host').attachShadow({ mode: 'open' })
      root.innerHTML = '<div style="width:80px;height:40px;border-radius:20px"></div>'
      const el = root.firstElementChild
      const handle = TobiGlass.attachGlass(el)
      const id = /#([\w-]+)/.exec(el.style.backdropFilter)[1]
      return { mode: handle.mode, inShadow: !!root.getElementById(id), inDocument: !!document.getElementById(id) }
    })
    assert.deepEqual(found, { mode: 'refract', inShadow: true, inDocument: false })
  })

  it('attaches and detaches by attribute', async () => {
    const steps = await page.evaluate(async () => {
      const tick = () => new Promise((r) => setTimeout(r, 30))
      const el = document.createElement('button')
      el.style.cssText = 'position:absolute;left:300px;top:60px;width:90px;height:40px;border-radius:20px'
      el.setAttribute('data-glass', '')
      document.body.appendChild(el)
      await tick()
      const added = el.getAttribute('data-tobiglass')
      el.setAttribute('data-glass', 'frost')
      await tick()
      const frost = el.getAttribute('data-tobiglass')
      el.removeAttribute('data-glass')
      await tick()
      const removed = el.hasAttribute('data-tobiglass')
      el.setAttribute('data-glass', '')
      await tick()
      el.remove()
      await tick()
      return { added, frost, removed, afterRemove: TobiGlass.glassOf(el) === undefined }
    })
    assert.deepEqual(steps, { added: 'refract', frost: 'frost', removed: false, afterRemove: true })
  })

  it('ignores invalid options instead of throwing', async () => {
    const mode = await page.evaluate(() => {
      const g = document.getElementById('g')
      g.style.setProperty('--glass-profile', 'banana')
      g.style.setProperty('--glass-ior', 'abc')
      return TobiGlass.attachGlass(g, { bevel: -50, depth: Number.NaN, ior: 99, dispersion: 7, mode: 'nope' }).mode
    })
    assert.equal(mode, 'refract')
    assert.deepEqual(errors, [])
  })
})

describe('press', () => {
  it('swells while pressed and returns to rest', async () => {
    await open()
    await page.evaluate(() => TobiGlass.attachPress(document.getElementById('reset')))
    const box = await page.locator('#reset').boundingBox()
    await page.mouse.move(box.x + 5, box.y + 5)
    await page.mouse.down()
    await page.waitForTimeout(400)
    const pressed = await page.evaluate(() => parseFloat(document.getElementById('reset').style.scale))
    assert.ok(pressed > 1.04, `pressed scale ${pressed}`)
    await page.mouse.up()
    await page.mouse.move(400, 10)
    await page.waitForTimeout(1500)
    assert.equal(await page.evaluate(() => document.getElementById('reset').style.scale), '')
  })

  it('stays still under prefers-reduced-motion', async () => {
    await open(FIXTURE, { reducedMotion: 'reduce' })
    await page.evaluate(() => TobiGlass.attachPress(document.getElementById('reset')))
    const box = await page.locator('#reset').boundingBox()
    await page.mouse.move(box.x + 5, box.y + 5)
    await page.mouse.down()
    await page.waitForTimeout(200)
    assert.equal(await page.evaluate(() => document.getElementById('reset').style.scale), '')
    await page.mouse.up()
  })
})

describe('<tobi-switch>', () => {
  beforeEach(() => open())

  it('is a switch for assistive tech and toggles from the keyboard', async () => {
    const sw = page.locator('#sw')
    assert.equal(await sw.getAttribute('role'), 'switch')
    assert.equal(await sw.getAttribute('aria-checked'), 'false')
    assert.equal(await sw.getAttribute('tabindex'), '0')
    await page.evaluate(() => {
      window.events = []
      for (const type of ['input', 'change']) document.getElementById('sw').addEventListener(type, () => window.events.push(type))
    })
    await sw.focus()
    await page.keyboard.press('Space')
    assert.equal(await sw.getAttribute('aria-checked'), 'true')
    assert.match(await formData(), /wifi=on/)
    await page.keyboard.press('Enter')
    assert.equal(await sw.getAttribute('aria-checked'), 'false')
    assert.doesNotMatch(await formData(), /wifi=/)
    assert.deepEqual(await page.evaluate(() => window.events), ['input', 'change', 'input', 'change'])
  })

  it('toggles on click, through its label, and moves its thumb', async () => {
    const left = () => page.evaluate(() => document.getElementById('sw').shadowRoot.querySelector('.thumb').getBoundingClientRect().left)
    const start = await left()
    await page.locator('#sw').click()
    await settle()
    assert.equal(await page.locator('#sw').getAttribute('aria-checked'), 'true')
    assert.ok((await left()) > start + 10)
    await page.locator('#label').click({ position: { x: 4, y: 8 } })
    assert.equal(await page.locator('#sw').getAttribute('aria-checked'), 'false')
  })

  it('can be dragged, and a short drag back does not toggle', async () => {
    const box = await page.locator('#sw').boundingBox()
    const y = box.y + box.height / 2
    await page.mouse.move(box.x + 12, y)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width - 6, y, { steps: 6 })
    await page.mouse.up()
    assert.equal(await page.locator('#sw').getAttribute('aria-checked'), 'true')
    // 끌다가 제자리로 돌아오면 그대로다
    await page.mouse.move(box.x + box.width - 10, y)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width - 30, y, { steps: 3 })
    await page.mouse.move(box.x + box.width - 10, y, { steps: 3 })
    await page.mouse.up()
    assert.equal(await page.locator('#sw').getAttribute('aria-checked'), 'true')
  })

  it('does nothing while disabled and leaves the tab order', async () => {
    const off = page.locator('#off')
    assert.equal(await off.getAttribute('aria-disabled'), 'true')
    assert.equal(await off.getAttribute('tabindex'), null)
    await off.click({ force: true })
    assert.equal(await off.getAttribute('aria-checked'), 'false')
  })

  it('goes back to its first state on form reset', async () => {
    await page.locator('#sw').click()
    assert.match(await formData(), /wifi=on/)
    await page.locator('#reset').click()
    assert.equal(await page.locator('#sw').getAttribute('aria-checked'), 'false')
    assert.doesNotMatch(await formData(), /wifi=/)
  })

  it('settles as an opaque knob: glass only while it moves', async () => {
    await page.locator('#sw').click()
    // 움직이는 동안에는 부풀었다가 (> 0), 멈추면 정확히 0으로 돌아온다
    await page.waitForFunction(() => Number(document.getElementById('sw').style.getPropertyValue('--_a')) > 0.3)
    const read = (name) => page.evaluate((n) => document.getElementById('sw').style.getPropertyValue(n), name)
    await page.waitForFunction(() => document.getElementById('sw').style.getPropertyValue('--_p') === '1.0000', null, { timeout: 4000 })
    await page.waitForTimeout(300)
    assert.equal(await read('--_a'), '0.0000')
    assert.equal(await read('--_p'), '1.0000')
  })
})

describe('<tobi-slider>', () => {
  beforeEach(() => open())

  it('exposes its range and steps from the keyboard', async () => {
    const sl = page.locator('#sl')
    assert.equal(await sl.getAttribute('role'), 'slider')
    assert.deepEqual([await sl.getAttribute('aria-valuemin'), await sl.getAttribute('aria-valuemax'), await sl.getAttribute('aria-valuenow')], ['0', '10', '4'])
    await sl.focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowUp')
    assert.equal(await sl.getAttribute('aria-valuenow'), '6')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('PageDown')
    assert.equal(await sl.getAttribute('aria-valuenow'), '4')
    await page.keyboard.press('End')
    assert.equal(await sl.getAttribute('aria-valuenow'), '10')
    await page.keyboard.press('ArrowRight')
    assert.equal(await sl.getAttribute('aria-valuenow'), '10')
    await page.keyboard.press('Home')
    assert.equal(await sl.getAttribute('aria-valuenow'), '0')
    assert.match(await formData(), /vol=0/)
  })

  it('has no floating point tails on fractional steps', async () => {
    await page.locator('#fine').focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    assert.equal(await page.evaluate(() => document.getElementById('fine').value), 0.3)
    assert.match(await formData(), /fine=0\.3(&|$)/)
  })

  it('follows a drag, sends input while moving and change once', async () => {
    await page.evaluate(() => {
      window.events = []
      for (const type of ['input', 'change']) document.getElementById('sl').addEventListener(type, () => window.events.push(type))
    })
    const box = await page.locator('#sl').boundingBox()
    const y = box.y + box.height / 2
    await page.mouse.move(box.x + 2, y)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width - 1, y, { steps: 8 })
    await page.mouse.up()
    assert.equal(await page.evaluate(() => document.getElementById('sl').value), 10)
    const events = await page.evaluate(() => window.events)
    assert.equal(events.filter((e) => e === 'change').length, 1)
    assert.ok(events.filter((e) => e === 'input').length >= 2)
    assert.equal(events.at(-1), 'change')
  })

  it('clamps and snaps values set from script, and survives bad attributes', async () => {
    const values = await page.evaluate(() => {
      const sl = document.getElementById('sl')
      const out = []
      sl.value = 99
      out.push(sl.value)
      sl.value = -5
      out.push(sl.value)
      sl.value = 3.4
      out.push(sl.value)
      sl.value = Number.NaN
      out.push(sl.value)
      sl.setAttribute('step', '0')
      sl.setAttribute('max', '-3')
      sl.value = 5
      out.push(sl.value)
      return out
    })
    assert.deepEqual(values, [10, 0, 3, 0, 0])
    assert.deepEqual(errors, [])
  })

  it('goes back to its value attribute on form reset', async () => {
    await page.locator('#sl').focus()
    await page.keyboard.press('End')
    await page.locator('#reset').click()
    assert.equal(await page.evaluate(() => document.getElementById('sl').value), 4)
  })
})

describe('<tobi-segmented>', () => {
  beforeEach(() => open())
  const state = () =>
    page.evaluate(() => [...document.querySelectorAll('#seg > button')].map((b) => `${b.value}:${b.getAttribute('aria-checked')}:${b.tabIndex}`))

  it('is a radio group with a single tab stop', async () => {
    assert.equal(await page.locator('#seg').getAttribute('role'), 'radiogroup')
    assert.deepEqual(await state(), ['a:false:-1', 'b:true:0', 'c:false:-1', 'd:false:-1'])
    assert.match(await formData(), /view=b/)
  })

  it('arrows move the selection, skip disabled items and wrap', async () => {
    await page.evaluate(() => {
      window.changes = 0
      document.getElementById('seg').addEventListener('change', () => window.changes++)
    })
    await page.locator('#seg > button[value=b]').focus()
    await page.keyboard.press('ArrowRight')
    assert.equal(await page.evaluate(() => document.getElementById('seg').value), 'd')
    assert.equal(await page.evaluate(() => document.activeElement.value), 'd')
    await page.keyboard.press('ArrowRight')
    assert.equal(await page.evaluate(() => document.getElementById('seg').value), 'a')
    await page.keyboard.press('End')
    assert.equal(await page.evaluate(() => document.getElementById('seg').value), 'd')
    assert.equal(await page.evaluate(() => window.changes), 3)
    assert.match(await formData(), /view=d/)
  })

  it('a click selects, a click on a disabled item or the same item does not', async () => {
    await page.evaluate(() => {
      window.changes = 0
      document.getElementById('seg').addEventListener('change', () => window.changes++)
    })
    await page.locator('#seg > button[value=a]').click()
    await page.locator('#seg > button[value=a]').click()
    await page.locator('#seg > button[value=c]').click({ force: true })
    assert.equal(await page.evaluate(() => document.getElementById('seg').value), 'a')
    assert.equal(await page.evaluate(() => window.changes), 1)
  })

  it('the lens lands on the selected item', async () => {
    await page.locator('#seg > button[value=d]').click()
    await settle()
    const off = await page.evaluate(() => {
      const seg = document.getElementById('seg')
      const lens = seg.shadowRoot.querySelector('.lens').getBoundingClientRect()
      const item = seg.querySelector('[value=d]').getBoundingClientRect()
      return [Math.abs(lens.left - item.left), Math.abs(lens.width - item.width)]
    })
    assert.ok(off[0] < 1 && off[1] < 1, `lens off by ${off}`)
  })

  it('follows items added later', async () => {
    await page.evaluate(() => {
      const seg = document.getElementById('seg')
      const b = document.createElement('button')
      b.value = 'e'
      b.textContent = 'Epsilon'
      seg.appendChild(b)
      seg.value = 'e'
    })
    await settle()
    assert.equal((await state()).at(-1), 'e:true:0')
  })
})

describe('<tobi-checkbox>', () => {
  beforeEach(() => open())
  const cb = () => page.locator('#cb')

  it('is a checkbox, toggles with Space and click, and joins the form', async () => {
    assert.equal(await cb().getAttribute('role'), 'checkbox')
    assert.equal(await cb().getAttribute('aria-checked'), 'false')
    await cb().focus()
    await page.keyboard.press('Space')
    assert.equal(await cb().getAttribute('aria-checked'), 'true')
    assert.match(await formData(), /agree=yes/)
    await cb().click()
    assert.equal(await cb().getAttribute('aria-checked'), 'false')
    assert.doesNotMatch(await formData(), /agree=/)
  })

  it('reads as mixed while indeterminate, and a press resolves it', async () => {
    await page.evaluate(() => (document.getElementById('cb').indeterminate = true))
    assert.equal(await cb().getAttribute('aria-checked'), 'mixed')
    await cb().click()
    assert.equal(await cb().getAttribute('aria-checked'), 'true')
    assert.equal(await page.evaluate(() => document.getElementById('cb').indeterminate), false)
  })

  it('ignores input while disabled and resets with its form', async () => {
    await cb().click()
    await page.locator('#reset').click()
    assert.equal(await cb().getAttribute('aria-checked'), 'false')
    await page.evaluate(() => (document.getElementById('cb').disabled = true))
    await cb().click({ force: true })
    assert.equal(await cb().getAttribute('aria-checked'), 'false')
    assert.equal(await cb().getAttribute('tabindex'), null)
  })
})

describe('<tobi-dialog>', () => {
  beforeEach(() => open())
  const state = () =>
    page.evaluate(() => {
      const d = document.getElementById('dlg')
      const inner = d.shadowRoot.querySelector('dialog')
      return { attr: d.hasAttribute('open'), open: inner.open, modal: inner.matches(':modal'), value: d.returnValue, overflow: document.documentElement.style.overflow }
    })

  it('opens as a labelled modal of glass, takes focus and locks scrolling', async () => {
    await page.evaluate(() => document.getElementById('dlg').show())
    await page.waitForTimeout(400)
    const s = await state()
    assert.deepEqual([s.attr, s.open, s.modal, s.overflow], [true, true, true, 'hidden'])
    const info = await page.evaluate(() => {
      const d = document.getElementById('dlg')
      const inner = d.shadowRoot.querySelector('dialog')
      return { label: inner.getAttribute('aria-label'), glass: inner.getAttribute('data-tobiglass'), focusInside: d.contains(document.activeElement) }
    })
    assert.deepEqual(info, { label: 'Delete file', glass: 'refract', focusInside: true })
    assert.deepEqual(errors, [])
  })

  it('Escape closes it, fires close and releases the page', async () => {
    await page.evaluate(() => {
      window.closeCount = 0
      const d = document.getElementById('dlg')
      d.addEventListener('close', () => window.closeCount++)
      d.show()
    })
    await page.keyboard.press('Escape')
    await page.waitForTimeout(400)
    const s = await state()
    assert.deepEqual([s.attr, s.open, s.overflow], [false, false, ''])
    assert.equal(await page.evaluate(() => window.closeCount), 1)
  })

  it('data-close closes with a return value', async () => {
    await page.evaluate(() => document.getElementById('dlg').show())
    await page.locator('#dlg-ok').click()
    const s = await state()
    assert.deepEqual([s.open, s.value], [false, 'ok'])
  })

  it('a press outside closes it, unless told not to or the cancel is refused', async () => {
    const outside = () => page.mouse.click(5, 5)
    await page.evaluate(() => document.getElementById('dlg').show())
    await page.waitForTimeout(350)
    await outside()
    assert.equal((await state()).open, false)

    await page.evaluate(() => {
      const d = document.getElementById('dlg')
      d.setAttribute('no-light-dismiss', '')
      d.show()
    })
    await page.waitForTimeout(350)
    await outside()
    assert.equal((await state()).open, true)

    await page.evaluate(() => {
      const d = document.getElementById('dlg')
      d.removeAttribute('no-light-dismiss')
      d.addEventListener('cancel', (e) => e.preventDefault())
    })
    await outside()
    await page.keyboard.press('Escape')
    assert.equal((await state()).open, true)
  })

  it('removing it from the page releases the scroll lock', async () => {
    await page.evaluate(() => {
      const d = document.getElementById('dlg')
      d.show()
      d.remove()
    })
    assert.equal(await page.evaluate(() => document.documentElement.style.overflow), '')
  })
})

describe('toast()', () => {
  beforeEach(() => open())
  const toasts = () =>
    page.evaluate(() => [...(document.querySelector('tobi-toaster')?.shadowRoot.querySelectorAll('.toast:not([data-leaving])') ?? [])].map((t) => `${t.getAttribute('role')}|${t.querySelector('.title').textContent}`))

  it('makes its own region and announces politely, errors assertively', async () => {
    await page.evaluate(() => {
      TobiGlass.toast('Saved', { duration: 0 })
      TobiGlass.toast.error('Upload failed', { duration: 0, description: 'Try again' })
    })
    assert.deepEqual(await toasts(), ['status|Saved', 'alert|Upload failed'])
    assert.equal(await page.locator('tobi-toaster').getAttribute('role'), 'region')
    assert.equal(await page.locator('tobi-toaster').getAttribute('aria-label'), 'Notifications')
    await page.waitForTimeout(200)
    assert.equal(await page.evaluate(() => document.querySelector('tobi-toaster').shadowRoot.querySelector('.toast').getAttribute('data-tobiglass')), 'refract')
  })

  it('never interprets text as HTML', async () => {
    await page.evaluate(() => {
      window.pwned = false
      TobiGlass.toast({ title: '<img src=x onerror="window.pwned=true">', description: '<b>bold</b>', duration: 0, action: { label: '<i>go</i>', onClick() {} } })
    })
    await page.waitForTimeout(200)
    const result = await page.evaluate(() => {
      const root = document.querySelector('tobi-toaster').shadowRoot
      return { pwned: window.pwned, injected: root.querySelectorAll('img,b,i').length, title: root.querySelector('.title').textContent }
    })
    assert.deepEqual(result, { pwned: false, injected: 0, title: '<img src=x onerror="window.pwned=true">' })
  })

  it('leaves by itself, stays with duration 0, and keeps at most `max`', async () => {
    await page.evaluate(() => {
      TobiGlass.toast('quick', { duration: 200 })
      TobiGlass.toast('sticky', { duration: 0 })
    })
    await page.waitForTimeout(900)
    assert.deepEqual(await toasts(), ['status|sticky'])
    await page.evaluate(() => {
      for (let i = 0; i < 7; i++) TobiGlass.toast('n' + i, { duration: 0 })
    })
    assert.deepEqual(await toasts(), ['status|n3', 'status|n4', 'status|n5', 'status|n6'])
    await page.evaluate(() => TobiGlass.toast.dismiss())
    await page.waitForTimeout(600)
    assert.equal(await page.evaluate(() => document.querySelector('tobi-toaster').shadowRoot.querySelectorAll('.toast').length), 0)
  })

  it('runs its action once and closes', async () => {
    await page.evaluate(() => {
      window.undone = 0
      TobiGlass.toast('Deleted', { duration: 0, action: { label: 'Undo', onClick: () => window.undone++ } })
    })
    await page.locator('tobi-toaster').getByRole('button', { name: 'Undo' }).click()
    assert.equal(await page.evaluate(() => window.undone), 1)
    assert.deepEqual(await toasts(), [])
  })
})

describe('motion attributes', () => {
  const MOTION = url('./fixtures/motion.html')
  const state = (id) =>
    page.evaluate((id) => {
      const e = document.getElementById(id)
      const c = getComputedStyle(e)
      return { revealed: e.getAttribute('data-revealed'), opacity: Number(c.opacity), translate: c.translate }
    }, id)

  it('reveals what is on screen, waits for what is not, and ends without a transition', async () => {
    await open(MOTION)
    assert.equal(await page.evaluate(() => document.documentElement.hasAttribute('data-tobi-motion')), true)
    await page.waitForFunction(() => document.getElementById('near').getAttribute('data-revealed') === 'done')
    assert.deepEqual(await state('near'), { revealed: 'done', opacity: 1, translate: 'none' })
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('near')).transitionDuration), '0s')
    const far = await state('far')
    assert.equal(far.revealed, null)
    assert.equal(far.opacity, 0)
    await page.evaluate(() => document.getElementById('far').scrollIntoView())
    await page.waitForFunction(() => document.getElementById('far').getAttribute('data-revealed') === 'done')
    assert.equal((await state('far')).opacity, 1)
    assert.deepEqual(errors, [])
  })

  it('staggers children, and never fades a container that holds glass', async () => {
    await open(MOTION)
    assert.deepEqual(
      await page.evaluate(() => ['s1', 's2'].map((id) => document.getElementById(id).getAttribute('data-reveal-delay'))),
      ['0', '50'],
    )
    // 유리를 품은 그릇은 숨겨진 동안에도 불투명하다
    await context.close()
    context = await browser.newContext({ viewport: { width: 520, height: 520 } })
    page = await context.newPage()
    await page.addInitScript(() => (window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} }))
    await page.goto(MOTION)
    await page.waitForTimeout(200)
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('holder')).opacity), '1')
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('near')).opacity), '0')
  })

  it('reveals elements added later', async () => {
    await open(MOTION)
    await page.evaluate(() => {
      const e = Object.assign(document.createElement('div'), { id: 'late', className: 'box', textContent: 'late' })
      e.setAttribute('data-reveal', 'scale')
      document.body.prepend(e)
    })
    await page.waitForFunction(() => document.getElementById('late').getAttribute('data-revealed') === 'done')
  })

  it('hides nothing and moves nothing with reduced motion', async () => {
    await open(MOTION, { reducedMotion: 'reduce' })
    assert.equal(await page.evaluate(() => document.documentElement.hasAttribute('data-tobi-motion')), false)
    assert.equal((await state('far')).opacity, 1)
    const box = await page.locator('#tilt').boundingBox()
    await page.mouse.move(box.x + 10, box.y + 10)
    await page.waitForTimeout(200)
    assert.equal(await page.evaluate(() => document.getElementById('tilt').style.transform), '')
    await page.evaluate(() => document.getElementById('count').scrollIntoView())
    assert.equal(await page.locator('#count').textContent(), '$48,210.50 total')
  })

  it('tilts toward the pointer and settles back', async () => {
    await open(MOTION)
    const box = await page.locator('#tilt').boundingBox()
    await page.mouse.move(box.x + box.width - 4, box.y + 4)
    await page.waitForFunction(() => /rotateX\((?!0\.000)/.test(document.getElementById('tilt').style.transform))
    const t = await page.evaluate(() => {
      const e = document.getElementById('tilt')
      return { transform: e.style.transform, x: e.style.getPropertyValue('--pointer-x') }
    })
    assert.match(t.transform, /rotateX\(\d/, 'top edge tips back')
    assert.match(t.transform, /rotateY\(\d/, 'right edge tips away')
    assert.ok(parseFloat(t.x) > 90)
    await page.mouse.move(5, 500)
    await page.waitForFunction(() => document.getElementById('tilt').style.transform === '')
  })

  it('counts up to the number it started with, keeping the format', async () => {
    await open(MOTION)
    const seen = await page.evaluate(
      () =>
        new Promise((done) => {
          const e = document.getElementById('count'), texts = []
          new MutationObserver(() => texts.push(e.textContent)).observe(e, { childList: true, characterData: true, subtree: true })
          e.scrollIntoView()
          setTimeout(() => done(texts), 900)
        }),
    )
    assert.ok(seen.length > 3, 'it animates')
    assert.match(seen[0], /^\$\d[\d,]*\.\d\d total$/)
    assert.equal(seen.at(-1), '$48,210.50 total')
    assert.equal(await page.locator('#count').textContent(), '$48,210.50 total')
  })

  it('data-toast shows a toast, and stops a link that leads nowhere', async () => {
    await open(MOTION)
    await page.locator('#demo').click()
    assert.equal(await page.evaluate(() => document.querySelector('tobi-toaster').shadowRoot.querySelector('.title').textContent), 'Demo link')
    assert.equal(await page.evaluate(() => location.hash), '')
    await page.locator('#real').click()
    assert.equal(await page.evaluate(() => location.hash), '#far')
  })
})

describe('the dead-control finder', () => {
  it('names the controls that do nothing, even beside a clock and right after a toast', async () => {
    await open(url('./fixtures/dead.html'))
    assert.deepEqual(await findDeadControls(page), ['Dead link', 'Dead button'])
  })
})

describe('cost', () => {
  it('lets go of the filter far from the viewport and takes it back on the way in', async () => {
    await open(FIXTURE)
    const state = await page.evaluate(async () => {
      const spacer = document.createElement('div')
      spacer.style.height = '6000px'
      document.body.appendChild(spacer)
      const far = document.createElement('div')
      far.style.cssText = 'width:200px;height:80px;border-radius:20px'
      document.body.appendChild(far)
      const handle = TobiGlass.attachGlass(far)
      await handle.ready
      const read = () => ({ mode: far.getAttribute('data-tobiglass'), filter: far.style.backdropFilter })
      const away = read()
      far.scrollIntoView()
      await new Promise((r) => setTimeout(r, 200))
      await handle.ready
      const here = read()
      scrollTo(0, 0)
      await new Promise((r) => setTimeout(r, 200))
      return { away, here, back: read() }
    })
    assert.deepEqual(state.away, { mode: 'refract', filter: '' })
    assert.match(state.here.filter, /url\("?#tobiglass-/)
    assert.deepEqual(state.back, { mode: 'refract', filter: '' })
  })

  it('a large panel refracts at once from small corner and edge tiles', async () => {
    await open(FIXTURE)
    const state = await page.evaluate(async () => {
      const big = document.createElement('div')
      big.style.cssText = 'position:absolute;left:10px;top:10px;width:900px;height:500px;border-radius:40px'
      document.body.appendChild(big)
      const handle = TobiGlass.attachGlass(big)
      const first = big.style.backdropFilter
      const id = /#([\w-]+)/.exec(first)?.[1]
      const images = [...document.getElementById(id).querySelectorAll('feImage')].map((i) => [+i.getAttribute('width'), +i.getAttribute('height')])
      // 크기를 바꿔도 조각은 그대로: 새 필터는 같은 그림을 다시 쓴다
      const hrefs = (f) => [...f.querySelectorAll('feImage')].map((i) => i.getAttribute('href')).join()
      const before = hrefs(document.getElementById(id))
      big.style.width = '700px'
      handle.refresh()
      await new Promise((r) => requestAnimationFrame(r))
      const next = /#([\w-]+)/.exec(big.style.backdropFilter)[1]
      const specular = big.style.getPropertyValue('--tobiglass-specular')
      const bmp = [...document.getElementById(next).querySelectorAll('feImage')].every((i) => i.getAttribute('href').startsWith('data:image/bmp;base64,'))
      // 빛 맵: 모서리 넷은 알파 BMP, 띠 넷은 그라디언트. 배경 위치·크기 목록도 여덟 개
      const painted = getComputedStyle(big).backgroundImage
      // 브라우저가 모서리 BMP의 알파를 그대로 읽는지: 그려서 읽은 알파와 파일에 적은 알파를 견준다
      const corner = /url\("(data:image\/bmp;base64,[^"]+)"\)/.exec(specular)?.[1]
      let alpha = null
      if (corner) {
        const img = new Image()
        img.src = corner
        await img.decode()
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0)
        const drawn = ctx.getImageData(0, 0, img.width, img.height).data
        const bytes = Uint8Array.from(atob(corner.split(',')[1]), (c) => c.charCodeAt(0))
        const offset = new DataView(bytes.buffer).getUint32(10, true)
        let worst = 0
        let lit = 0
        for (let y = 0; y < img.height; y++) {
          for (let x = 0; x < img.width; x++) {
            const want = bytes[offset + ((img.height - 1 - y) * img.width + x) * 4 + 3]
            if (want > 0) lit++
            worst = Math.max(worst, Math.abs(drawn[(y * img.width + x) * 4 + 3] - want))
          }
        }
        alpha = { worst, lit, size: img.width * img.height }
      }
      return { first, images, layers: [specular.split('url(').length - 1, specular.split('linear-gradient(').length - 1], sizes: getComputedStyle(big).backgroundSize.split(',').length, painted: painted.split('linear-gradient(').length - 1, bmp, alpha, same: hrefs(document.getElementById(next)) === before, moved: next !== id }
    })
    assert.match(state.first, /url\("?#tobiglass-/, 'refracts without waiting for an encoder')
    assert.equal(state.images.length, 8)
    // 모서리는 반지름(40)보다 조금 크고, 띠는 면을 가로지른다
    assert.ok(state.images.every(([w, h]) => w <= 900 && h <= 500 && Math.min(w, h) <= 42), JSON.stringify(state.images))
    assert.deepEqual(state.layers, [4, 4])
    assert.equal(state.painted, 4, 'the browser accepts the gradient layers')
    assert.ok(state.sizes >= 8, String(state.sizes))
    assert.equal(state.bmp, true, 'refraction pieces are BMP')
    assert.ok(state.alpha, 'rim-light corners are BMP')
    assert.ok(state.alpha.lit > 0 && state.alpha.lit < state.alpha.size, JSON.stringify(state.alpha))
    assert.ok(state.alpha.worst <= 1, `the browser reads the corner alpha: ${JSON.stringify(state.alpha)}`)
    assert.deepEqual([state.same, state.moved], [true, true])
  })

  it('encodes a large round map off the main thread and refracts once it arrives', async () => {
    await open(FIXTURE)
    const state = await page.evaluate(async () => {
      // 원은 모서리가 면 전체라 조각으로 나눌 수 없다
      const big = document.createElement('div')
      big.style.cssText = 'position:absolute;left:10px;top:10px;width:420px;height:420px;border-radius:50%'
      document.body.appendChild(big)
      const handle = TobiGlass.attachGlass(big)
      const first = big.style.backdropFilter
      await handle.ready
      return { first, after: big.style.backdropFilter }
    })
    assert.doesNotMatch(state.first, /url\(/, 'no refraction before the map exists')
    assert.match(state.first, /saturate/)
    assert.match(state.after, /url\("?#tobiglass-/)
  })

  it('keeps the number of live filters bounded on a long page', async () => {
    await open(FIXTURE)
    const live = await page.evaluate(async () => {
      for (let i = 0; i < 300; i++) {
        const el = document.createElement('div')
        el.style.cssText = 'width:300px;height:60px;margin:20px;border-radius:16px'
        el.setAttribute('data-glass', '')
        document.body.appendChild(el)
      }
      await new Promise((r) => setTimeout(r, 300))
      const count = () => [...document.querySelectorAll('[data-glass]')].filter((e) => getComputedStyle(e).backdropFilter !== 'none').length
      const top = count()
      scrollTo(0, document.documentElement.scrollHeight / 2)
      await new Promise((r) => setTimeout(r, 300))
      return { top, middle: count(), total: document.querySelectorAll('[data-tobiglass]').length }
    })
    assert.equal(live.total, 300)
    // 화면(800px)과 위아래 한 화면씩: 80px 간격이면 30개 안팎
    assert.ok(live.top <= 40 && live.middle <= 45, JSON.stringify(live))
    assert.ok(live.top > 0 && live.middle > 0, JSON.stringify(live))
  })
})

describe('budget', () => {
  it('keeps filters on the smallest surfaces within the budget and the rest as tint', async () => {
    await open(FIXTURE)
    const state = await page.evaluate(async () => {
      const made = []
      // 화면 520x520 = 270400 px². 큰 판 4장(각 400x300=120000)과 단추 10개(각 80x32)
      for (let i = 0; i < 4; i++) {
        const el = document.createElement('div')
        el.style.cssText = `position:absolute;left:${i * 20}px;top:${i * 20}px;width:400px;height:300px;border-radius:30px`
        document.body.appendChild(el)
        made.push(TobiGlass.attachGlass(el))
      }
      for (let i = 0; i < 10; i++) {
        const el = document.createElement('button')
        el.style.cssText = `position:absolute;left:${i * 40}px;top:460px;width:80px;height:32px;border-radius:16px`
        document.body.appendChild(el)
        made.push(TobiGlass.attachGlass(el))
      }
      const fixture = TobiGlass.glassOf(document.getElementById('g'))
      await Promise.all(made.map((h) => h.ready))
      await new Promise((r) => setTimeout(r, 100))
      const count = () => made.filter((h) => h.element.style.backdropFilter !== '').length
      const at15 = count()
      TobiGlass.setGlassBudget(0.2, { adaptive: false })
      await new Promise((r) => setTimeout(r, 100))
      const at02 = count()
      const idle = made.filter((h) => h.element.getAttribute('data-tobiglass-idle') === 'budget').length
      const modes = new Set(made.map((h) => h.element.getAttribute('data-tobiglass')))
      TobiGlass.setGlassBudget(10)
      await new Promise((r) => setTimeout(r, 100))
      const at10 = count()
      TobiGlass.setGlassBudget(1.5, { adaptive: true })
      return { at15, at02, idle, at10, modes: [...modes], fixture: !!fixture }
    })
    // 1.5배 = 405600: 단추 10개(25600) + 큰 판 3장(360000)
    assert.equal(state.at15, 13)
    // 0.2배 = 54080: 단추 10개만
    assert.equal(state.at02, 10)
    assert.equal(state.idle, 4)
    assert.deepEqual(state.modes, ['refract'])
    assert.equal(state.at10, 14)
  })

  it('an open modal dialog gets the budget first', async () => {
    await open(FIXTURE)
    const state = await page.evaluate(async () => {
      // 작은 유리들이 예산을 다 쓴 뒤에 큰 모달이 열린다
      TobiGlass.setGlassBudget(0.3, { adaptive: false })
      const made = []
      for (let i = 0; i < 12; i++) {
        const el = document.createElement('button')
        el.style.cssText = `position:absolute;left:${(i % 4) * 120}px;top:${Math.floor(i / 4) * 100}px;width:110px;height:90px;border-radius:20px`
        document.body.appendChild(el)
        made.push(TobiGlass.attachGlass(el))
      }
      const dialog = document.body.appendChild(document.createElement('tobi-dialog'))
      dialog.setAttribute('label', 'Check')
      dialog.innerHTML = '<p style="height:200px">Hello</p>'
      await Promise.all(made.map((h) => h.ready))
      await new Promise((r) => setTimeout(r, 100))
      dialog.open = true
      await new Promise((r) => setTimeout(r, 400))
      const panel = dialog.shadowRoot.querySelector('dialog')
      const result = {
        dialog: panel.style.backdropFilter !== '',
        idle: panel.getAttribute('data-tobiglass-idle'),
        others: made.filter((h) => h.element.getAttribute('data-tobiglass-idle') === 'budget').length,
      }
      dialog.open = false
      await new Promise((r) => setTimeout(r, 500))
      result.after = made.filter((h) => h.element.style.backdropFilter !== '').length
      TobiGlass.setGlassBudget(1.5, { adaptive: true })
      return result
    })
    assert.equal(state.dialog, true, 'the modal must refract')
    assert.equal(state.idle, null)
    assert.ok(state.others > 0, 'page glass gives way')
    // 닫으면 페이지 유리가 예산을 되찾는다 (0.3배 = 81120 px²: 110x90 단추 일고여덟 개, 픽스처의 컨트롤 손잡이도 몫을 쓴다)
    assert.ok(state.after >= 7 && state.after > 12 - state.others, JSON.stringify(state))
  })
})
