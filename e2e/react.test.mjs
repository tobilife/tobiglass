import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { after, before, beforeEach, describe, it } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { build } from 'esbuild'
import { chromium } from 'playwright'

// React 컴포넌트를 진짜 브라우저에서: 서버에서 렌더하고 수화한 뒤 역할, 키보드, 폼 값, 라벨, RTL, 스킨이 붙는지 본다.
// 커스텀 요소 쪽 같은 시험은 e2e/glass.test.mjs에 있다.
const OUT = fileURLToPath(new URL('./.out/react/', import.meta.url))
const fixture = (name) => fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url))

let browser
let context
let page
const errors = []

before(async () => {
  mkdirSync(OUT, { recursive: true })
  const common = { bundle: true, format: 'esm', jsx: 'automatic', logLevel: 'error', define: { 'process.env.NODE_ENV': '"production"' } }
  // 고전 스크립트로 묶는다: file:// 에서는 모듈 스크립트가 CORS로 막힌다
  await build({ ...common, entryPoints: [fixture('react-client.mjs')], outfile: `${OUT}client.js`, platform: 'browser', format: 'iife' })
  // 서버 쪽은 같은 앱을 node용으로 묶는다 (TS 소스를 바로 불러올 수 없어서)
  await build({ ...common, entryPoints: [fixture('react-app.mjs')], outfile: `${OUT}app.mjs`, platform: 'node', packages: 'external' })
  const { createElement } = await import('react')
  const { renderToString } = await import('react-dom/server')
  const { App } = await import(pathToFileURL(`${OUT}app.mjs`).href)
  const body = renderToString(createElement(App))
  writeFileSync(
    `${OUT}index.html`,
    `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;padding:24px;font:14px sans-serif;background:linear-gradient(90deg,#e11d48,#2563eb)}form{display:grid;gap:16px;justify-items:start}</style></head><body><div id="root">${body}</div><script src="client.js"></script></body></html>`,
  )
  browser = await chromium.launch()
})
after(async () => browser?.close())

async function open(options = {}) {
  await context?.close()
  context = await browser.newContext({ viewport: { width: 560, height: 720 }, ...options })
  page = await context.newPage()
  errors.length = 0
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto(pathToFileURL(`${OUT}index.html`).href)
  await page.waitForFunction(() => document.querySelector('[data-tobi=slider][data-live]'))
}

const formData = () => page.evaluate(() => new URLSearchParams(new FormData(document.getElementById('form'))).toString())
const painted = (selector, name) => page.evaluate(([s, n]) => parseFloat(document.querySelector(s).style.getPropertyValue(n)), [selector, name])
const settle = () => page.waitForTimeout(900)
// UI SDK가 id를 자기 것으로 쓸 수 있어서, 칠한 변수는 이름이나 위치로 찾는다
const SW = '#wifi-label [data-tobi=switch]'
const SL = '#form [data-tobi=slider]'
const SEG = '#form [data-tobi=segmented-control]'

beforeEach(() => open())
after(async () => context?.close())

describe('React components after hydration', () => {
  it('hydrate without mismatches or errors', async () => {
    assert.deepEqual(await page.evaluate(() => window.hydrationErrors), [])
    assert.deepEqual(errors, [])
    // 스타일시트는 컴포넌트마다 한 번
    assert.equal(await page.locator('style[data-href*="tobiglass-switch"]').count(), 1)
  })

  it('Switch: named by its label, toggles by click and Space, submits on Enter, joins the form', async () => {
    const sw = page.getByRole('switch', { name: 'Wi-Fi', exact: true })
    assert.equal(await sw.getAttribute('aria-checked'), 'false')
    await page.locator('#wifi-label').click({ position: { x: 4, y: 4 } })
    assert.equal(await sw.getAttribute('aria-checked'), 'true')
    assert.match(await formData(), /wifi=on/)
    await sw.focus()
    await page.keyboard.press('Space')
    assert.equal(await sw.getAttribute('aria-checked'), 'false')
    // UI SDK는 네이티브 체크박스처럼 Enter를 폼 제출에 쓴다: 스위치는 그대로다
    await page.keyboard.press('Enter')
    assert.equal(await sw.getAttribute('aria-checked'), 'false')
    assert.equal(await page.evaluate(() => window.submits), 1)
    await page.keyboard.press('Space')
    assert.equal(await sw.getAttribute('aria-checked'), 'true')
    await settle()
    assert.equal(await painted(SW, '--_p'), 1)
    assert.equal(await painted(SW, '--_a'), 0)
  })

  it('Switch: disabled does not toggle; controlled follows its state', async () => {
    const off = page.getByRole('switch', { name: 'Off', exact: true })
    await off.click({ force: true })
    assert.equal(await off.getAttribute('aria-checked'), 'false')
    assert.doesNotMatch(await formData(), /off=/)
    await page.getByRole('switch', { name: 'Controlled', exact: true }).click()
    assert.equal(await page.locator('#ctl-out').textContent(), 'true')
    await settle()
    assert.equal(await painted('[aria-label=Controlled]', '--_p'), 1)
  })

  it('Slider: steps from the keyboard, joins the form, and the skin follows', async () => {
    const input = page.getByRole('slider', { name: 'Volume', exact: true })
    await input.focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    assert.equal(await input.inputValue(), '6')
    assert.match(await formData(), /vol=6/)
    await page.keyboard.press('End')
    await settle()
    assert.match(await formData(), /vol=10/)
    assert.equal(await painted(SL, '--_f'), 1)
  })

  it('Slider: a press on the track moves the value and swells the thumb while held', async () => {
    const box = await page.locator(SL).boundingBox()
    await page.mouse.move(box.x + 6, box.y + box.height / 2)
    await page.mouse.down()
    await page.waitForTimeout(300)
    assert.ok((await painted(SL, '--_a')) > 0.5, 'the thumb swells while held')
    await page.mouse.up()
    await settle()
    assert.match(await formData(), /vol=0/)
    assert.equal(await painted(SL, '--_a'), 0)
  })

  it('Slider: arrows follow the reading direction in RTL', async () => {
    const input = page.getByRole('slider', { name: 'RTL volume', exact: true })
    await input.focus()
    await page.keyboard.press('ArrowRight')
    assert.equal(await input.inputValue(), '4')
  })

  it('SegmentedControl: one tab stop, arrows skip disabled items, the lens moves', async () => {
    const group = page.getByRole('radiogroup', { name: 'View', exact: true })
    assert.equal(await group.getByRole('radio', { checked: true }).textContent(), 'Beta')
    await group.getByRole('radio', { name: 'Beta', exact: true }).focus()
    await page.keyboard.press('ArrowRight')
    assert.equal(await group.getByRole('radio', { checked: true }).textContent(), 'Delta')
    assert.match(await formData(), /view=d/)
    await settle()
    const lens = await page.locator(`${SEG} .lens`).boundingBox()
    const item = await group.getByRole('radio', { name: 'Delta', exact: true }).boundingBox()
    assert.ok(Math.abs(lens.x - item.x) < 2 && Math.abs(lens.width - item.width) < 2, 'the lens sits on the chosen item')
  })

  it('SegmentedControl: arrows follow the reading direction in RTL', async () => {
    const group = page.getByRole('radiogroup', { name: 'RTL view', exact: true })
    await group.getByRole('radio', { name: 'A', exact: true }).focus()
    await page.keyboard.press('ArrowLeft')
    assert.equal(await group.getByRole('radio', { checked: true }).textContent(), 'B')
  })

  it('Checkbox: toggles, clears the mixed state, joins the form, and form reset restores it', async () => {
    const cb = page.getByRole('checkbox', { name: 'Agree', exact: true })
    await cb.click()
    assert.equal(await cb.getAttribute('aria-checked'), 'true')
    assert.match(await formData(), /agree=yes/)
    const mixed = page.getByRole('checkbox', { name: 'All', exact: true })
    assert.equal(await mixed.getAttribute('aria-checked'), 'mixed')
    await mixed.focus()
    await page.keyboard.press('Space')
    assert.notEqual(await mixed.getAttribute('aria-checked'), 'mixed')
    // 폼 reset은 reset 이벤트가 끝난 뒤에 적용된다
    await page.locator('#reset').click()
    await page.waitForFunction(() => document.querySelector('[aria-label=Agree]').getAttribute('aria-checked') === 'false')
    assert.equal(await mixed.getAttribute('aria-checked'), 'mixed')
  })

  it('Button: a real button with glass attached', async () => {
    const button = page.getByRole('button', { name: 'Save', exact: true })
    assert.equal(await button.getAttribute('class'), 'btn')
    // 엔진에 따라 refract 또는 frost: 어느 쪽이든 유리가 붙었다는 표시
    await page.waitForFunction(() => document.querySelector('.btn').hasAttribute('data-tobiglass'))
  })

  it('reduced motion: skins jump straight to their place', async () => {
    await open({ reducedMotion: 'reduce' })
    await page.getByRole('switch', { name: 'Wi-Fi', exact: true }).click()
    await page.waitForTimeout(50)
    assert.equal(await painted(SW, '--_p'), 1)
    assert.equal(await painted(SW, '--_a'), 0)
  })
})
