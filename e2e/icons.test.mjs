// <tobi-icon>: 이름으로 그리고, 접근성 속성을 정하고, 타일은 유리가 되고, 늦게 등록해도 다시 그린다.
import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

import { chromium } from 'playwright'

import { decodePng } from './lib/png.mjs'

const dist = (file) => fileURLToPath(new URL(`../dist/${file}`, import.meta.url))

let browser
let page
const errors = []
const warnings = []

before(async () => {
  browser = await chromium.launch()
})
after(async () => {
  await browser?.close()
})

async function open(body, { icons = true, glass = false } = {}) {
  await page?.context().close()
  const context = await browser.newContext({ viewport: { width: 400, height: 300 } })
  page = await context.newPage()
  errors.length = 0
  warnings.length = 0
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'warning' && warnings.push(m.text()))
  await page.setContent(
    `<!doctype html><html><body style="margin:0;font-size:32px;background:linear-gradient(90deg,#0ea5e9,#f43f5e)">${body}</body></html>`,
  )
  if (glass) await page.addScriptTag({ path: dist('tobiglass.global.js') })
  if (icons) await page.addScriptTag({ path: dist('tobiglass-icons.global.js') })
}

const svgOf = (selector) =>
  page.evaluate((s) => {
    const svg = document.querySelector(s)?.shadowRoot?.querySelector('svg')
    if (!svg) return null
    const box = svg.getBoundingClientRect()
    return { width: box.width, height: box.height, stroke: svg.getAttribute('stroke-width'), html: svg.innerHTML }
  }, selector)

describe('<tobi-icon>', () => {
  beforeEach(() => (page = page ?? null))

  it('draws the named icon at the font size, hidden from screen readers', async () => {
    await open('<p style="color:#fff">Next <tobi-icon id="a" name="arrow-right"></tobi-icon></p>')
    const svg = await svgOf('#a')
    assert.equal(svg.width, 32)
    assert.equal(svg.stroke, '1.75')
    assert.match(svg.html, /M5 12h14/)
    assert.equal(await page.getAttribute('#a', 'aria-hidden'), 'true')
    // 실제로 보인다: 흰 선이 그려진 화소가 있다
    const box = await page.locator('#a').boundingBox()
    const png = decodePng(await page.screenshot({ clip: box }))
    let white = 0
    for (let i = 0; i < png.data.length; i += 4) if (png.data[i] > 230 && png.data[i + 1] > 230 && png.data[i + 2] > 230) white++
    assert.ok(white > 20, `expected white stroke pixels, got ${white}`)
    assert.deepEqual(errors, [])
  })

  it('draws the tobiglass originals by name, with a label', async () => {
    await open('<p style="color:#fff"><tobi-icon id="a" name="window-sunk" label="Page not found"></tobi-icon></p>')
    const svg = await svgOf('#a')
    assert.equal(svg.width, 32)
    assert.match(svg.html, /M3 7h18/)
    assert.equal(await page.getAttribute('#a', 'role'), 'img')
    assert.equal(await page.getAttribute('#a', 'aria-label'), 'Page not found')
    assert.deepEqual(warnings, [])
  })

  it('takes size, stroke, variant and label', async () => {
    await open('<tobi-icon id="a" name="check" size="20" stroke="2.5" variant="duo" label="Done"></tobi-icon>')
    const svg = await svgOf('#a')
    assert.equal(svg.width, 20)
    assert.equal(svg.stroke, '2.5')
    assert.match(svg.html, /^<g opacity="\.22"/)
    assert.equal(await page.getAttribute('#a', 'role'), 'img')
    assert.equal(await page.getAttribute('#a', 'aria-label'), 'Done')
    assert.equal(await page.getAttribute('#a', 'aria-hidden'), null)
    await page.evaluate(() => document.getElementById('a').setAttribute('name', 'x'))
    assert.match((await svgOf('#a')).html, /M18 6 6 18/)
  })

  it('finds old names and warns once about unknown ones', async () => {
    await open('<tobi-icon id="a" name="x-circle"></tobi-icon><tobi-icon id="b" name="nope"></tobi-icon><tobi-icon name="nope"></tobi-icon>')
    assert.match((await svgOf('#a')).html, /circle/)
    assert.equal(await svgOf('#b'), null)
    assert.equal(await page.getAttribute('#b', 'data-missing'), '')
    assert.equal(warnings.filter((w) => w.includes('"nope"')).length, 1)
  })

  it('draws icons that are registered after the element', async () => {
    await open('<tobi-icon id="a" name="heart"></tobi-icon>', { icons: false })
    await page.addScriptTag({ path: dist('tobiglass-icons.global.js') })
    assert.match((await svgOf('#a')).html, /path/)
  })

  it('tile sits on real glass', async () => {
    await open('<div style="padding:40px"><tobi-icon id="a" name="sun" tile style="color:#fff;--glass-mode:refract"></tobi-icon></div>', { glass: true })
    await page.waitForFunction(() => document.getElementById('a').getAttribute('data-tobiglass') === 'refract')
    const box = await page.locator('#a').boundingBox()
    assert.equal(box.width, 64)
    assert.equal(box.height, 64)
    assert.match(await page.evaluate(() => getComputedStyle(document.getElementById('a')).backdropFilter), /url\("?#tobiglass-/)
    assert.deepEqual(errors, [])
  })
})
