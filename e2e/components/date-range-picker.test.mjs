import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, styleOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const WIDE = { width: 1000, height: 900 }
const PANEL = '[data-tobi=date-range-picker-calendar]'
const trigger = (id) => `#${id} [data-tobi=date-range-picker-trigger]`
const start = '#stay [data-tobi=date-range-picker-input]:not([aria-label="End date"])'
const end = '#stay [data-tobi=date-range-picker-input][aria-label="End date"]'
const day = (date) => `${PANEL} [data-slot=calendar-day][data-value="${date}"]`
const PRESET = `${PANEL} [data-tobi=date-range-picker-preset]`
// 크기는 배치 상자로 잰다: 여는 중의 배율이나 누름 스프링이 그리는 크기는 대상의 크기가 아니다
const rect = (page, s) => page.evaluate((s) => ({ width: document.querySelector(s).offsetWidth, height: document.querySelector(s).offsetHeight }), s)
const textIs = (page, s, text) => page.waitForFunction(([s, t]) => document.querySelector(s)?.textContent === t, [s, text], { timeout: 5000 })
const focusOn = (page, s) => page.waitForFunction((s) => document.activeElement?.matches(s) ?? false, s, { timeout: 5000 })
const focusDay = (page, date) => page.waitForFunction((d) => document.activeElement?.getAttribute('data-value') === d, date, { timeout: 5000 })
/** 달력 판이 다 열렸는가 (여는 중과 닫히는 중은 뺀다) */
const opened = (page) =>
  page.waitForFunction(
    (s) => {
      const el = document.querySelector(s)
      return !!el && el.checkVisibility() && !el.hasAttribute('data-starting-style') && !el.hasAttribute('data-ending-style')
    },
    PANEL,
    { timeout: 5000 },
  )
const closed = (page) =>
  page.waitForFunction(
    (s) => {
      const el = document.querySelector(s)
      return !el || !el.checkVisibility()
    },
    PANEL,
    { timeout: 5000 },
  )
const system = (page, value) =>
  page.evaluate((v) => {
    const probe = document.createElement('i')
    probe.style.backgroundColor = v
    document.body.append(probe)
    const out = getComputedStyle(probe).backgroundColor
    probe.remove()
    return out
  }, value)

describe(`DateRangePicker (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every control named (${colorScheme})`, async () => {
      const m = await mount('date-range-picker', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as two named date fields and a collapsed button named by the range', async () => {
    const m = await mount('date-range-picker')
    const { page } = m
    const tree = await page.locator('#stay').ariaSnapshot()
    assert.match(tree, /- textbox "Start date"[\s\S]*- textbox "End date"[\s\S]*- button "Choose dates, [^"]*October 16, 2026 to [^"]*October 20, 2026"/)
    assert.equal(await page.getAttribute(trigger('stay'), 'aria-haspopup'), 'dialog')
    assert.equal(await page.getAttribute(trigger('stay'), 'aria-expanded'), 'false')
    assert.equal(await page.inputValue(start), '10/16/2026')
    assert.equal(await page.inputValue(end), '10/20/2026')
    assert.match(await page.locator('#trip').ariaSnapshot(), /- button "Choose dates"/)
    assert.equal((await page.textContent(trigger('trip'))).trim(), 'Choose dates')
    await m.close()
  })

  it('opens a glass dialog of two months on the trigger, focuses the range start, and Escape returns focus', async () => {
    const m = await mount('date-range-picker', { viewport: WIDE })
    const { page } = m
    await page.waitForFunction((s) => document.querySelector(s)?.hasAttribute('data-tobiglass'), trigger('stay'))
    await page.click(trigger('stay'))
    await opened(page)
    await page.waitForFunction((s) => document.querySelector(s)?.hasAttribute('data-tobiglass'), PANEL)
    assert.equal(await page.getAttribute(trigger('stay'), 'aria-expanded'), 'true')
    const dialog = page.getByRole('dialog', { name: 'Choose dates' })
    const tree = await dialog.ariaSnapshot()
    assert.match(tree, /- button "Previous month"[\s\S]*- button "Next month"/)
    assert.match(tree, /- grid "October 2026"[\s\S]*- grid "November 2026"/)
    assert.match(tree, /- gridcell "[^"]*October 18, 2026" \[selected\]/)
    assert.match(tree, /- button "Long weekend"/)
    await focusDay(page, '2026-10-16')
    await page.keyboard.press('Escape')
    await closed(page)
    await focusOn(page, trigger('stay'))
    assert.equal(await page.getAttribute(trigger('stay'), 'aria-expanded'), 'false')
    assert.equal(await page.textContent('#value'), '', 'Escape changes nothing')
    await m.close()
  })

  it('picks a range with the keyboard alone: Enter opens, arrows move, Enter twice picks, and it closes', async () => {
    const m = await mount('date-range-picker', { viewport: WIDE })
    const { page } = m
    await tabTo(page, trigger('stay'))
    assert.ok(await hasFocusRing(page), 'the trigger shows a ring')
    await page.keyboard.press('Enter')
    await opened(page)
    await focusDay(page, '2026-10-16')
    await page.keyboard.press('ArrowRight')
    await focusDay(page, '2026-10-17')
    assert.ok(await hasFocusRing(page), 'the focused day shows a ring')
    await page.keyboard.press('ArrowRight')
    await focusDay(page, '2026-10-18')
    await page.keyboard.press('Enter')
    await page.keyboard.press('ArrowDown')
    await focusDay(page, '2026-10-25')
    await page.waitForFunction((s) => document.querySelector(s)?.hasAttribute('data-preview'), day('2026-10-21'))
    await page.keyboard.press('Enter')
    await textIs(page, '#value', '["2026-10-18","2026-10-25"]')
    await closed(page)
    await focusOn(page, trigger('stay'))
    assert.equal(await page.inputValue(start), '10/18/2026')
    assert.equal(await page.inputValue(end), '10/25/2026')
    await m.close()
  })

  it('opens from the start field with Alt+ArrowDown', async () => {
    const m = await mount('date-range-picker', { viewport: WIDE })
    const { page } = m
    await tabTo(page, start)
    await page.keyboard.press('Alt+ArrowDown')
    await opened(page)
    await page.keyboard.press('Escape')
    await closed(page)
    await m.close()
  })

  it('picks a range across two months by click', async () => {
    const m = await mount('date-range-picker', { viewport: WIDE })
    const { page } = m
    await page.click(trigger('stay'))
    await opened(page)
    await page.click(day('2026-10-30'))
    await page.waitForFunction((s) => document.querySelector(s)?.hasAttribute('data-range-start'), day('2026-10-30'))
    await page.click(day('2026-11-03'))
    await textIs(page, '#value', '["2026-10-30","2026-11-03"]')
    await closed(page)
    assert.equal(await page.inputValue(end), '11/03/2026')
    await m.close()
  })

  it('picks a preset by click and by key, and marks it pressed', async () => {
    const m = await mount('date-range-picker', { viewport: WIDE })
    const { page } = m
    await page.click(trigger('stay'))
    await opened(page)
    assert.equal(await page.getAttribute(PRESET, 'aria-pressed'), 'false')
    const r = await rect(page, PRESET)
    assert.ok(r.height >= 44, JSON.stringify(r))
    await focusDay(page, '2026-10-16')
    // Tab은 날에서 미리 정한 범위로 간다
    await page.keyboard.press('Tab')
    await focusOn(page, PRESET)
    assert.ok(await hasFocusRing(page), 'the preset shows a ring')
    await page.keyboard.press('Enter')
    await textIs(page, '#value', '["2026-10-23","2026-10-26"]')
    await closed(page)
    await page.click(trigger('stay'))
    await opened(page)
    assert.equal(await page.getAttribute(PRESET, 'aria-pressed'), 'true')
    await page.keyboard.press('Escape')
    await closed(page)
    // 다른 범위를 고른 뒤 누르면 다시 그 범위가 된다
    await page.click(trigger('stay'))
    await opened(page)
    await page.click(day('2026-10-02'))
    await page.click(day('2026-10-04'))
    await textIs(page, '#value', '["2026-10-02","2026-10-04"]')
    await closed(page)
    await page.click(trigger('stay'))
    await opened(page)
    assert.equal(await page.getAttribute(PRESET, 'aria-pressed'), 'false')
    await page.click(PRESET)
    await textIs(page, '#value', '["2026-10-23","2026-10-26"]')
    await closed(page)
    await m.close()
  })

  it('takes typed dates and submits both ends under their names', async () => {
    const m = await mount('date-range-picker')
    const { page } = m
    await page.click('#form button[type=submit]')
    await textIs(page, '#sent', '["2026-10-16","2026-10-20"]')
    await page.fill(start, '10/01/2026')
    await page.keyboard.press('Tab')
    await page.fill(end, '10/05/2026')
    await page.keyboard.press('Tab')
    await textIs(page, '#value', '["2026-10-01","2026-10-05"]')
    await page.click('#form button[type=submit]')
    await textIs(page, '#sent', '["2026-10-01","2026-10-05"]')
    await m.close()
  })

  it('as one button, writes the range it picked into the button and its name', async () => {
    const m = await mount('date-range-picker', { viewport: WIDE })
    const { page } = m
    await page.click(trigger('trip'))
    await opened(page)
    await page.click(day('2026-10-14'))
    await page.click(day('2026-10-18'))
    await closed(page)
    await page.waitForFunction((s) => document.querySelector(s)?.textContent.trim() === 'Oct 14 – 18, 2026', trigger('trip'))
    assert.equal(await page.getAttribute(trigger('trip'), 'aria-label'), 'Choose dates, Oct 14 – 18, 2026')
    assert.deepEqual(await page.$$eval('#trip input[type=hidden][name=trip]', (els) => els.map((el) => el.value)), ['2026-10-14', '2026-10-18'])
    const r = await rect(page, trigger('trip'))
    assert.ok(r.width > 120 && r.height >= 44, JSON.stringify(r))
    await m.close()
  })

  it('keeps 44 point targets', async () => {
    const m = await mount('date-range-picker', { viewport: WIDE })
    const { page } = m
    await page.click(trigger('stay'))
    await opened(page)
    for (const s of [trigger('stay'), day('2026-10-16'), `${PANEL} [data-tobi=date-range-picker-step]`]) {
      const r = await rect(page, s)
      assert.ok(r.width >= 44 && r.height >= 44, `${s} ${JSON.stringify(r)}`)
    }
    await m.close()
  })

  it('follows the reading direction: fields swap, chevrons mirror, arrows follow reading order', async () => {
    for (const [dir, side, scale] of [
      ['ltr', 'left', 'none'],
      ['rtl', 'right', '-1 1'],
    ]) {
      const m = await mount('date-range-picker', { dir, viewport: WIDE })
      const { page } = m
      assert.equal(await sideOf(page, start, end), side, dir)
      await page.click(trigger('stay'))
      await opened(page)
      assert.equal(await styleOf(page, `${PANEL} [data-tobi=date-range-picker-step] svg`, 'scale'), scale, dir)
      await focusDay(page, '2026-10-16')
      await page.keyboard.press('ArrowLeft')
      await focusDay(page, dir === 'rtl' ? '2026-10-17' : '2026-10-15')
      await m.close()
    }
  })

  it('opens without the springy scale for reduced motion', async () => {
    const moving = await mount('date-range-picker', { viewport: WIDE })
    await moving.page.click(trigger('stay'))
    await opened(moving.page)
    assert.match(await styleOf(moving.page, PANEL, 'transition-property'), /scale/)
    assert.match(await styleOf(moving.page, day('2026-10-16'), 'transition-duration'), /[1-9]/)
    await moving.close()
    const still = await mount('date-range-picker', { viewport: WIDE, reducedMotion: 'reduce' })
    await still.page.click(trigger('stay'))
    await opened(still.page)
    assert.equal(await styleOf(still.page, PANEL, 'transition-property'), 'opacity')
    assert.doesNotMatch(await styleOf(still.page, day('2026-10-16'), 'transition-duration'), /[1-9]/)
    await still.close()
  })

  if (ENGINE === 'chromium')
    it('keeps the panel edge, the trigger edge and the range in forced colours', async () => {
      const m = await mount('date-range-picker', { viewport: WIDE, forcedColors: 'active' })
      const { page } = m
      assert.notEqual(await styleOf(page, trigger('stay'), 'border-top-style'), 'none')
      await page.click(trigger('stay'))
      await opened(page)
      assert.notEqual(await styleOf(page, PANEL, 'border-top-style'), 'none')
      const highlight = await system(page, 'Highlight')
      for (const date of ['2026-10-16', '2026-10-18']) assert.equal(await styleOf(page, day(date), 'background-color'), highlight, date)
      await m.close()
    })
})
