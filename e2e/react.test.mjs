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

describe('template components after hydration', () => {
  const glassed = (selector) => page.waitForFunction((s) => document.querySelector(s)?.hasAttribute('data-tobiglass'), selector)

  it('Toggle: pressed by click and Space; a group moves focus with arrows and keeps several pressed', async () => {
    const pin = page.getByRole('button', { name: 'Pin', exact: true })
    await pin.click()
    assert.equal(await pin.getAttribute('aria-pressed'), 'true')
    await page.keyboard.press('Space')
    assert.equal(await pin.getAttribute('aria-pressed'), 'false')
    await glassed('#pin')
    const bold = page.getByRole('button', { name: 'Bold', exact: true })
    const italic = page.getByRole('button', { name: 'Italic', exact: true })
    assert.equal(await bold.getAttribute('aria-pressed'), 'true')
    await bold.focus()
    await page.keyboard.press('ArrowRight')
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Italic')
    await page.keyboard.press('Space')
    assert.equal(await italic.getAttribute('aria-pressed'), 'true')
    assert.equal(await bold.getAttribute('aria-pressed'), 'true')
  })

  it('RadioGroup: click and arrows choose one, the form gets its value, the box is glass', async () => {
    assert.match(await formData(), /plan=basic/)
    await page.getByRole('radio', { name: 'Pro', exact: true }).click()
    assert.match(await formData(), /plan=pro/)
    await page.keyboard.press('ArrowDown')
    assert.equal(await page.getByRole('radio', { name: 'Team', exact: true }).getAttribute('aria-checked'), 'true')
    assert.match(await formData(), /plan=team/)
    await glassed('[data-tobi=radio][data-checked] .box')
  })

  it('Field: the label names and focuses the input, the description describes it, typing joins the form', async () => {
    const email = page.getByRole('textbox', { name: 'Email', exact: true })
    await page.getByText('Email', { exact: true }).click()
    assert.equal(await email.evaluate((el) => el === document.activeElement), true)
    assert.equal(await email.getAttribute('aria-describedby').then((id) => page.locator(`[id="${id}"]`).textContent()), 'For receipts only.')
    await page.keyboard.type('me@example.com')
    await page.getByRole('textbox', { name: 'Note', exact: true }).fill('Hi')
    assert.match(await formData(), /email=me%40example\.com/)
    assert.match(await formData(), /note=Hi/)
  })

  it('Accordion: opens to the full height, closes, and each item is glass', async () => {
    const question = page.getByRole('button', { name: 'When does it ship?', exact: true })
    await question.click()
    assert.equal(await question.getAttribute('aria-expanded'), 'true')
    const panel = page.getByRole('region', { name: 'When does it ship?', exact: true })
    await panel.waitFor()
    // 열림 애니메이션이 끝나면 높이는 내용 높이 그대로다
    await page.waitForTimeout(500)
    assert.equal(await panel.evaluate((el) => Math.round(el.getBoundingClientRect().height) === Math.round(el.firstElementChild.getBoundingClientRect().height) && el.offsetHeight > 0), true)
    await glassed('#faq [data-slot=accordion-item]')
    await question.click()
    assert.equal(await question.getAttribute('aria-expanded'), 'false')
    await page.waitForFunction(() => !document.querySelector('#faq [data-slot=accordion-panel]'))
  })

  it('Dialog: opens as a labelled glass modal, traps focus, closes with Escape and returns focus', async () => {
    const trigger = page.getByRole('button', { name: 'Open dialog', exact: true })
    await trigger.click()
    const dialog = page.getByRole('dialog', { name: 'Delete file?', exact: true })
    await dialog.waitFor()
    await glassed('[data-slot=dialog-content][data-tobi=dialog]')
    assert.equal(await dialog.evaluate((el) => el.contains(document.activeElement)), true)
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.querySelector('[data-slot=dialog-content]'))
    assert.equal(await trigger.evaluate((el) => el === document.activeElement), true)
  })

  it('Drawer: opens a glass sheet with a named handle and closes from inside', async () => {
    await page.getByRole('button', { name: 'Open sheet', exact: true }).click()
    await page.getByRole('dialog', { name: 'Filters', exact: true }).waitFor()
    assert.equal(await page.getByRole('button', { name: 'Resize', exact: true }).count(), 1)
    await glassed('[data-slot=drawer-content][data-tobi=drawer]')
    await page.getByRole('button', { name: 'Done', exact: true }).click()
    await page.waitForFunction(() => !document.querySelector('[data-slot=drawer-content]'))
  })

  it('Toaster: toast() shows a glass card with its type, and Close dismisses it', async () => {
    await page.locator('#notify').click()
    const card = page.locator('[data-tobi=toaster] [data-slot=toast]')
    await card.waitFor()
    assert.equal(await card.getAttribute('data-type'), 'success')
    assert.match(await card.textContent(), /Saved.*All changes are stored\./)
    await glassed('[data-tobi=toaster] [data-slot=toast]')
    await card.getByRole('button', { name: 'Close', exact: true }).click()
    await page.waitForFunction(() => !document.querySelector('[data-tobi=toaster] [data-slot=toast]'))
    assert.deepEqual(errors, [])
  })

  it('Select: a glass trigger opens a glass list, picks by click and keyboard, skips disabled, joins the form', async () => {
    const trigger = page.getByRole('combobox', { name: 'Role', exact: true })
    assert.match(await trigger.textContent(), /Viewer/)
    assert.match(await formData(), /role=viewer/)
    await glassed('#form [data-tobi=select]')
    await trigger.click()
    const list = page.getByRole('listbox')
    await list.waitFor()
    await glassed('[data-tobi=select-list]')
    assert.equal(await page.getByRole('option', { name: 'Viewer', exact: true }).getAttribute('aria-selected'), 'true')
    await page.getByRole('option', { name: 'Editor', exact: true }).click()
    await page.waitForFunction(() => !document.querySelector('[data-tobi=select-list]:popover-open'))
    assert.match(await trigger.textContent(), /Editor/)
    assert.match(await formData(), /role=editor/)
    // 키보드: 열고 내려가도 막힌 Owner는 고를 수 없다
    await trigger.focus()
    await page.keyboard.press('ArrowDown')
    await list.waitFor()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    assert.doesNotMatch(await formData(), /role=owner/)
    assert.deepEqual(errors, [])
  })

  it('TagInput: Enter and comma turn text into tags, Backspace removes one, the form gets one value per tag', async () => {
    const box = page.getByRole('textbox', { name: 'Topics', exact: true })
    const topics = () => page.evaluate(() => new FormData(document.getElementById('form')).getAll('topics'))
    assert.deepEqual(await topics(), ['design'])
    await box.click()
    await page.keyboard.type('research')
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => document.querySelectorAll('[data-tobi=tag-input] [data-slot=token-input-host]').length === 2)
    assert.deepEqual(await topics(), ['design', 'research'])
    // 쉼표도 태그를 끊는다; 같은 태그는 한 번만
    await page.keyboard.type('ux, design,')
    await page.waitForFunction(() => document.querySelectorAll('[data-tobi=tag-input] [data-slot=token-input-host]').length === 3)
    assert.deepEqual(await topics(), ['design', 'research', 'ux'])
    // 글자가 없을 때 Backspace는 마지막 태그를 통째로 뺀다
    await page.keyboard.press('Backspace')
    await page.waitForFunction(() => document.querySelectorAll('[data-tobi=tag-input] [data-slot=token-input-host]').length === 2)
    assert.deepEqual(await topics(), ['design', 'research'])
    // ×로도 뺀다
    await page.locator('[data-tobi=tag-input] [data-slot=token-input-token-remove]').first().click()
    await page.waitForFunction(() => document.querySelectorAll('[data-tobi=tag-input] [data-slot=token-input-host]').length === 1)
    assert.deepEqual(await topics(), ['research'])
    assert.deepEqual(errors, [])
  })

  it('Menu: opens a glass menu, moves with arrows, a checkbox item stays open, a plain item runs and closes', async () => {
    const trigger = page.getByRole('button', { name: 'Actions', exact: true })
    await trigger.click()
    const menu = page.getByRole('menu')
    await menu.waitFor()
    await glassed('[data-tobi=menu]')
    const grid = page.getByRole('menuitemcheckbox', { name: 'Show grid' })
    assert.equal(await grid.getAttribute('aria-checked'), 'false')
    await grid.click()
    assert.equal(await grid.getAttribute('aria-checked'), 'true')
    assert.equal(await menu.isVisible(), true)
    // 화살표로 첫 항목에 가서 Enter
    await page.keyboard.press('Home')
    await page.waitForFunction(() => document.activeElement?.closest('[role=menuitem]')?.textContent.startsWith('Rename'))
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => document.getElementById('picked').textContent === 'copy')
    await page.waitForFunction(() => !document.querySelector('[data-tobi=menu]:popover-open'))
    assert.equal(await trigger.evaluate((el) => el === document.activeElement), true)
  })

  it('Popover: opens a labelled glass dialog, closes with Escape and from inside, and returns focus', async () => {
    const trigger = page.getByRole('button', { name: 'Share', exact: true })
    await trigger.click()
    const pop = page.getByRole('dialog', { name: 'Share link', exact: true })
    await pop.waitFor()
    await glassed('[data-tobi=popover]')
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.querySelector('[data-tobi=popover]:popover-open'))
    assert.equal(await trigger.evaluate((el) => el === document.activeElement), true)
    await trigger.click()
    await pop.waitFor()
    await page.getByRole('button', { name: 'Copy link', exact: true }).click()
    await page.waitForFunction(() => !document.querySelector('[data-tobi=popover]:popover-open'))
  })

  it('Tabs: arrows move the selection, the panel follows, and the glass lens slides to the tab', async () => {
    const tab = (name) => page.getByRole('tab', { name, exact: true })
    await glassed('[data-tobi=tabs-list] .lens')
    const lensAt = () => page.evaluate(() => {
      const list = document.querySelector('[data-tobi=tabs-list]')
      return { x: parseFloat(list.style.getPropertyValue('--_x')), w: parseFloat(list.style.getPropertyValue('--_w')) }
    })
    const at = (name) => page.evaluate((n) => { const t = [...document.querySelectorAll('[role=tab]')].find((el) => el.textContent === n); return { x: t.offsetLeft, w: t.offsetWidth } }, name)
    assert.deepEqual(await lensAt(), await at('Plan'))
    await tab('Plan').focus()
    await page.keyboard.press('ArrowRight')
    assert.equal(await tab('Packing list').getAttribute('aria-selected'), 'true')
    await page.getByRole('tabpanel', { name: 'Packing list' }).waitFor()
    await page.waitForFunction(() => {
      const list = document.querySelector('[data-tobi=tabs-list]')
      const t = list.querySelector('[data-selected]')
      return Math.abs(parseFloat(list.style.getPropertyValue('--_x')) - t.offsetLeft) < 0.5
    })
    assert.equal((await lensAt()).w, (await at('Packing list')).w)
    await page.keyboard.press('End')
    assert.equal(await tab('Go').getAttribute('aria-selected'), 'true')
    // 패널은 따로 그린 테두리가 없다: 키보드로 들어가면 브라우저 기본 포커스 링이 보여야 한다
    await page.keyboard.press('Tab')
    const ring = await page.evaluate(() => {
      const el = document.activeElement
      return el?.getAttribute('role') === 'tabpanel' ? getComputedStyle(el).outlineStyle : 'not a panel'
    })
    if (ring !== 'not a panel') assert.notEqual(ring, 'none')
  })

  it('Tooltip: shows a glass note on hover, describes the trigger, and hides on Escape', async () => {
    const trigger = page.getByRole('button', { name: 'Archive', exact: true })
    await trigger.hover()
    await page.locator('[data-tobi=tooltip]').waitFor()
    await glassed('[data-tobi=tooltip]')
    const described = await trigger.getAttribute('aria-describedby')
    assert.ok(described && (await page.evaluate((id) => document.getElementById(id)?.textContent, described.split(' ')[0])).includes('Moves it out'))
    await page.keyboard.press('Escape')
    await page.locator('[data-tobi=tooltip]').waitFor({ state: 'hidden' })
  })

  it('Combobox: typing filters the glass list, Enter picks, and the input shows the choice', async () => {
    const input = page.getByRole('combobox', { name: 'Fruit' })
    await input.click()
    await input.fill('ch')
    await page.locator('[data-tobi=combobox-list]').waitFor()
    await glassed('[data-tobi=combobox-list]')
    await page.waitForFunction(() => [...document.querySelectorAll('[data-tobi=combobox-list] [role=option]')].filter((o) => o.getClientRects().length).map((o) => o.textContent).join() === 'Cherry')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => document.getElementById('fruit').textContent === 'cherry')
    assert.equal(await input.inputValue(), 'Cherry')
    await input.fill('zz')
    await page.getByText('No fruit found').waitFor()
    await page.keyboard.press('Escape')
  })

  it('DatePicker: the glass trigger opens a glass calendar, a day click sets the value', async () => {
    const trigger = page.locator('[data-tobi=date-picker-trigger]')
    await glassed('[data-tobi=date-picker-trigger]')
    assert.equal(await trigger.getAttribute('aria-haspopup'), 'dialog')
    await trigger.click()
    const calendar = page.locator('[data-tobi=date-picker-calendar]')
    await calendar.waitFor()
    await glassed('[data-tobi=date-picker-calendar]')
    await calendar.locator('[data-slot$=-day]:not([data-outside])', { hasText: /^20$/ }).click()
    await page.waitForFunction(() => document.getElementById('due').textContent === '2026-10-20')
    if (await calendar.isVisible()) await page.keyboard.press('Escape')
    await calendar.waitFor({ state: 'hidden' })
  })

  it('Carousel: glass steps page through the slides and hide at the ends', async () => {
    const prev = page.locator('#slides [data-slot=carousel-previous]')
    const next = page.locator('#slides [data-slot=carousel-next]')
    await glassed('#slides [data-slot=carousel-next]')
    assert.equal(await prev.getAttribute('aria-label'), 'Previous slide')
    assert.notEqual(await prev.getAttribute('data-disabled'), null)
    await next.click()
    await page.waitForFunction(() => document.querySelector('#slides [data-slot=carousel-viewport]').scrollLeft > 100)
    await next.click()
    await page.waitForFunction(() => document.querySelector('#slides [data-slot=carousel-next]').hasAttribute('data-disabled'))
    assert.equal(await page.locator('#slides [data-slot=carousel-item][data-active]').textContent(), 'Green')
  })

  it('Stepper: done steps are buttons that go back, the current step is marked, the bar is glass', async () => {
    const current = () => page.locator('#steps [aria-current=step]').textContent()
    assert.match(await current(), /Payment/)
    assert.equal(await page.locator('#steps button').count(), 2)
    assert.equal(await page.getByRole('navigation', { name: 'Progress' }).count(), 1)
    await glassed('#steps')
    await page.getByRole('button', { name: /^Cart\s*,\s*completed$/ }).click()
    assert.match(await current(), /Cart/)
    assert.equal(await page.locator('#steps button').count(), 0)
  })

  it('Progress and Kbd: a named progress bar with its value, an indeterminate one, and keycaps', async () => {
    const upload = page.getByRole('progressbar', { name: 'Upload' })
    assert.equal(await upload.getAttribute('aria-valuenow'), '40')
    assert.equal(await page.locator('#upload [data-slot=progress-value]').textContent(), '40%')
    assert.equal(await page.locator('#upload [data-slot=progress-indicator]').evaluate((el) => el.style.width), '40%')
    assert.equal(await page.getByRole('progressbar', { name: 'Loading' }).getAttribute('aria-valuenow'), null)
    assert.equal(await page.locator('#keys kbd').count(), 2)
    assert.deepEqual(errors, [])
  })
})
