import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, styleOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const WIDE = { width: 1000, height: 900 }
const day = (scope, date) => `${scope} [data-slot=calendar-day][data-value="${date}"]`
const step = (scope, name) => `${scope} [data-tobi=calendar-step][aria-label="${name}"]`
const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
/** 초점 받은 날이 `date`가 될 때까지 */
const focusOn = (page, date) => page.waitForFunction((d) => document.activeElement?.getAttribute('data-value') === d, date, { timeout: 5000 })
const textIs = (page, s, text) => page.waitForFunction(([s, t]) => document.querySelector(s)?.textContent === t, [s, text], { timeout: 5000 })
const has = (page, s, attr) => page.waitForFunction(([s, a]) => document.querySelector(s)?.hasAttribute(a) ?? false, [s, attr], { timeout: 5000 })
/** 계산된 스타일 하나가 `value`가 될 때까지 (전환 중에 읽지 않는다) */
const styleIs = (page, s, prop, value) => page.waitForFunction(([s, p, v]) => getComputedStyle(document.querySelector(s)).getPropertyValue(p) === v, [s, prop, value], { timeout: 5000 })
/** 시스템 색 하나의 계산값 (강제 색에서 비교한다) */
const system = (page, value, prop = 'background-color') =>
  page.evaluate(
    ([v, p]) => {
      const probe = document.createElement('i')
      probe.style.setProperty(p, v)
      document.body.append(probe)
      const out = getComputedStyle(probe).getPropertyValue(p)
      probe.remove()
      return out
    },
    [value, prop],
  )
const weekdays = (page, scope) => page.$$eval(`${scope} th`, (ths) => ths.map((th) => th.getAttribute('aria-label')))

describe(`Calendar (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every control named (${colorScheme})`, async () => {
      const m = await mount('calendar', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a heading, named month steps and a grid of named days with the selection and today marked', async () => {
    const m = await mount('calendar')
    const { page } = m
    const tree = await page.locator('#single').ariaSnapshot()
    assert.match(tree, /- heading "October 2026"/)
    assert.match(tree, /- button "Previous month"[\s\S]*- heading "October 2026"[\s\S]*- button "Next month"/)
    assert.match(tree, /- grid "October 2026"/)
    assert.match(tree, /- columnheader "Sunday"/)
    assert.match(tree, /- gridcell "Friday, October 16, 2026" \[selected\]/)
    assert.doesNotMatch(tree, /- gridcell "Saturday, October 17, 2026" \[selected\]/)
    await has(page, day('#single', '2026-10-12'), 'aria-current')
    assert.equal(await page.getAttribute(day('#single', '2026-10-12'), 'aria-current'), 'date')
    await m.close()
  })

  it('starts the week on the locale’s first day', async () => {
    const m = await mount('calendar')
    assert.equal((await weekdays(m.page, '#single'))[0], 'Sunday')
    assert.equal((await weekdays(m.page, '#gb'))[0], 'Monday')
    await m.close()
  })

  it('takes one tab stop on the selected day and moves by day, week, month and year with keys', async () => {
    const m = await mount('calendar')
    const { page } = m
    await tabTo(page, '#single [data-slot=calendar-day]')
    await focusOn(page, '2026-10-16')
    assert.ok(await hasFocusRing(page), 'the focused day shows a ring')
    for (const [key, date] of [
      ['ArrowRight', '2026-10-17'],
      ['ArrowDown', '2026-10-24'],
      ['ArrowUp', '2026-10-17'],
      ['ArrowLeft', '2026-10-16'],
      ['Home', '2026-10-11'],
      ['End', '2026-10-17'],
    ]) {
      await page.keyboard.press(key)
      await focusOn(page, date)
    }
    await page.keyboard.press('PageDown')
    await focusOn(page, '2026-11-17')
    await textIs(page, '#single [data-slot=calendar-heading]', 'November 2026')
    await page.keyboard.press('PageUp')
    await focusOn(page, '2026-10-17')
    await page.keyboard.press('Shift+PageDown')
    await focusOn(page, '2027-10-17')
    await textIs(page, '#single [data-slot=calendar-heading]', 'October 2027')
    await page.keyboard.press('Shift+PageUp')
    await focusOn(page, '2026-10-17')
    // Tab은 달력을 떠난다: 날마다 멈추지 않는다
    await page.keyboard.press('Tab')
    await page.waitForFunction(() => !document.activeElement?.closest('#single'))
    await m.close()
  })

  it('selects the focused day with Enter and Space', async () => {
    const m = await mount('calendar')
    const { page } = m
    await tabTo(page, '#single [data-slot=calendar-day]')
    await page.keyboard.press('ArrowRight')
    await focusOn(page, '2026-10-17')
    await page.keyboard.press('Enter')
    await textIs(page, '#picked', '2026-10-17')
    assert.equal(await page.getAttribute(day('#single', '2026-10-17'), 'aria-selected'), 'true')
    assert.equal(await page.getAttribute(day('#single', '2026-10-16'), 'aria-selected'), 'false')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Space')
    await textIs(page, '#picked', '2026-10-18')
    await m.close()
  })

  it('selects a day by click, and turns months with the buttons by click and by key, stopping at min', async () => {
    const m = await mount('calendar')
    const { page } = m
    await page.click(day('#single', '2026-10-20'))
    await textIs(page, '#picked', '2026-10-20')
    await page.click(step('#single', 'Next month'))
    await textIs(page, '#single [data-slot=calendar-heading]', 'November 2026')
    await page.click(step('#single', 'Previous month'))
    await textIs(page, '#single [data-slot=calendar-heading]', 'October 2026')
    await page.click(step('#single', 'Previous month'))
    await textIs(page, '#single [data-slot=calendar-heading]', 'September 2026')
    // min은 9월 1일: 더 앞으로 가지 않는다
    await page.waitForFunction((s) => document.querySelector(s)?.getAttribute('aria-disabled') === 'true', step('#single', 'Previous month'))
    await page.click(step('#single', 'Previous month'), { force: true })
    assert.equal(await page.textContent('#single [data-slot=calendar-heading]'), 'September 2026')
    await page.focus(step('#single', 'Next month'))
    await page.keyboard.press('Enter')
    await textIs(page, '#single [data-slot=calendar-heading]', 'October 2026')
    await page.keyboard.press('Space')
    await textIs(page, '#single [data-slot=calendar-heading]', 'November 2026')
    await m.close()
  })

  it('picks a range with two clicks over two months, draws it as a band and submits both ends', async () => {
    const m = await mount('calendar', { viewport: WIDE })
    const { page } = m
    const tree = await page.locator('#range').ariaSnapshot()
    assert.match(tree, /- grid "October 2026"[\s\S]*- grid "November 2026"/)
    assert.equal(await page.getAttribute('#range [role=grid]', 'aria-multiselectable'), 'true')
    await page.click(day('#range', '2026-10-14'))
    await has(page, day('#range', '2026-10-14'), 'data-range-start')
    await page.click(day('#range', '2026-10-18'))
    await textIs(page, '#range-value', '["2026-10-14","2026-10-18"]')
    await has(page, day('#range', '2026-10-16'), 'data-range-middle')
    await has(page, day('#range', '2026-10-18'), 'data-range-end')
    assert.equal(await page.getAttribute(day('#range', '2026-10-16'), 'aria-selected'), 'true')
    // 가운데는 모서리 없는 띠, 시작은 끝 쪽만, 끝은 시작 쪽만 각진다
    await styleIs(page, day('#range', '2026-10-16'), 'border-top-left-radius', '0px')
    await styleIs(page, day('#range', '2026-10-14'), 'border-top-right-radius', '0px')
    assert.notEqual(await styleOf(page, day('#range', '2026-10-14'), 'border-top-left-radius'), '0px')
    await styleIs(page, day('#range', '2026-10-18'), 'border-top-left-radius', '0px')
    assert.notEqual(await styleOf(page, day('#range', '2026-10-18'), 'border-top-right-radius'), '0px')
    assert.notEqual(await styleOf(page, day('#range', '2026-10-16'), 'background-color'), 'rgba(0, 0, 0, 0)')
    await page.click('#form button[type=submit]')
    await textIs(page, '#sent', '["2026-10-14","2026-10-18"]')
    await m.close()
  })

  it('picks a range with Enter, and Escape drops a start being picked', async () => {
    const m = await mount('calendar', { viewport: WIDE })
    const { page } = m
    await tabTo(page, '#range [data-slot=calendar-day]')
    // 고른 날이 없으면 오늘이 탭 자리다
    await focusOn(page, '2026-10-12')
    await page.keyboard.press('Enter')
    await has(page, day('#range', '2026-10-12'), 'data-range-start')
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.querySelector('#range [data-range-start]'))
    assert.equal(await page.textContent('#range-value'), '')
    await page.keyboard.press('Enter')
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight')
    await focusOn(page, '2026-10-15')
    await has(page, day('#range', '2026-10-14'), 'data-preview')
    await page.keyboard.press('Enter')
    await textIs(page, '#range-value', '["2026-10-12","2026-10-15"]')
    await m.close()
  })

  it('keeps 44 point days and month buttons, and rings a month button reached by Tab', async () => {
    const m = await mount('calendar')
    await tabTo(m.page, step('#single', 'Previous month'))
    assert.ok(await hasFocusRing(m.page), 'the step shows a ring')
    for (const s of [day('#single', '2026-10-16'), step('#single', 'Previous month'), step('#single', 'Next month')]) {
      const r = await rect(m.page, s)
      assert.ok(r.width >= 44 && r.height >= 44, `${s} ${JSON.stringify(r)}`)
    }
    await m.close()
  })

  it('can be drawn in glass', async () => {
    const m = await mount('calendar')
    await m.page.waitForFunction(() => document.querySelector('#gb [data-tobi=calendar]')?.hasAttribute('data-tobiglass'))
    assert.equal(await m.page.evaluate(() => document.querySelector('#single [data-tobi=calendar]').hasAttribute('data-tobiglass')), false)
    await m.close()
  })

  it('follows the reading direction: steps swap sides, chevrons mirror, arrows follow reading order, range ends flip', async () => {
    for (const [dir, side, scale] of [
      ['ltr', 'left', 'none'],
      ['rtl', 'right', '-1 1'],
    ]) {
      const m = await mount('calendar', { dir, viewport: WIDE })
      const { page } = m
      assert.equal(await sideOf(page, step('#single', 'Previous month'), step('#single', 'Next month')), side, dir)
      assert.equal(await styleOf(page, `${step('#single', 'Previous month')} svg`, 'scale'), scale, dir)
      await tabTo(page, '#single [data-slot=calendar-day]')
      await focusOn(page, '2026-10-16')
      await page.keyboard.press('ArrowLeft')
      await focusOn(page, dir === 'rtl' ? '2026-10-17' : '2026-10-15')
      await page.click(day('#range', '2026-10-14'))
      await page.click(day('#range', '2026-10-15'))
      await textIs(page, '#range-value', '["2026-10-14","2026-10-15"]')
      // 시작은 읽는 방향의 끝 쪽이 각진다: LTR에서 오른쪽, RTL에서 왼쪽
      await styleIs(page, day('#range', '2026-10-14'), dir === 'rtl' ? 'border-top-left-radius' : 'border-top-right-radius', '0px')
      await m.close()
    }
  })

  it('stops its transitions for reduced motion', async () => {
    const moving = await mount('calendar')
    assert.match(await styleOf(moving.page, day('#single', '2026-10-16'), 'transition-duration'), /[1-9]/)
    assert.match(await styleOf(moving.page, step('#single', 'Next month'), 'transition-duration'), /[1-9]/)
    await moving.close()
    const still = await mount('calendar', { reducedMotion: 'reduce' })
    assert.doesNotMatch(await styleOf(still.page, day('#single', '2026-10-16'), 'transition-duration'), /[1-9]/)
    assert.doesNotMatch(await styleOf(still.page, step('#single', 'Next month'), 'transition-duration'), /[1-9]/)
    await still.close()
  })

  if (ENGINE === 'chromium')
    // 강제 색에서도 고른 날은 Highlight로 남고, 판에는 테두리가 생긴다
    it('keeps the selection and the panel edge in forced colours', async () => {
      const m = await mount('calendar', { forcedColors: 'active' })
      const { page } = m
      assert.equal(await styleOf(page, day('#single', '2026-10-16'), 'background-color'), await system(page, 'Highlight'))
      assert.equal(await styleOf(page, day('#single', '2026-10-16'), 'color'), await system(page, 'HighlightText', 'color'))
      assert.notEqual(await styleOf(page, '#single [data-tobi=calendar]', 'border-top-style'), 'none')
      await m.close()
    })
})
