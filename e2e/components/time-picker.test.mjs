import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, styleOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const trigger = (id) => `#${id} [data-tobi=time-picker-trigger]`
const POPUP = '[data-tobi=time-picker-popup]'
/** 초점 받은 줄의 글 */
const focusIs = (page, text) => page.waitForFunction((t) => document.activeElement?.getAttribute('role') === 'option' && document.activeElement.textContent === t, text, { timeout: 5000 })
const focusOn = (page, selector) => page.waitForFunction((s) => document.activeElement?.matches(s) ?? false, selector, { timeout: 5000 })
/** 목록 판이 떴다 / 사라졌다 */
const opened = (page) => page.waitForFunction((s) => document.querySelector(`${s} [role=listbox]`) !== null, POPUP, { timeout: 5000 })
const closed = (page) => page.waitForFunction((s) => document.querySelector(s) === null, POPUP, { timeout: 5000 })
const sends = (page, name, value) => page.waitForFunction(([n, v]) => new FormData(document.querySelector('#form')).get(n) === v, [name, value], { timeout: 5000 })
const named = (page, id, name) => page.waitForFunction(([s, n]) => document.querySelector(s)?.getAttribute('aria-label') === n, [trigger(id), name], { timeout: 5000 })

describe(`TimePicker (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every trigger named (${colorScheme})`, async () => {
      const m = await mount('time-picker', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a collapsed button named by its label and time, opening a named dialog with a list of times in steps', async () => {
    const m = await mount('time-picker')
    const { page } = m
    assert.match(await page.locator('#start').ariaSnapshot(), /- button "Start, 9:30 AM"/)
    assert.match(await page.locator('#end').ariaSnapshot(), /- button "End"/)
    assert.equal(await page.getAttribute(trigger('start'), 'aria-haspopup'), 'dialog')
    assert.equal(await page.getAttribute(trigger('start'), 'aria-expanded'), 'false')
    await page.click(trigger('start'))
    await opened(page)
    assert.equal(await page.getAttribute(trigger('start'), 'aria-expanded'), 'true')
    const dialog = page.getByRole('dialog', { name: 'Start' })
    assert.equal(await dialog.count(), 1)
    assert.match(await dialog.ariaSnapshot(), /- listbox "Start"[\s\S]*- option "8:00 AM"[\s\S]*- option "9:30 AM" \[selected\]/)
    // 8:00부터 18:00까지 30분 간격
    assert.equal(await dialog.getByRole('option').count(), 21)
    assert.equal(await dialog.getByRole('option', { name: '6:00 PM', exact: true }).count(), 1)
    assert.equal(await dialog.getByRole('option', { name: '6:30 PM', exact: true }).count(), 0)
    await m.close()
  })

  it('opens with Enter on the chosen time, moves with the arrow keys and picks with Enter, then gives focus back', async () => {
    const m = await mount('time-picker')
    const { page } = m
    await tabTo(page, trigger('start'))
    assert.ok(await hasFocusRing(page), 'the trigger shows a ring')
    await page.keyboard.press('Enter')
    await opened(page)
    await focusIs(page, '9:30 AM')
    assert.ok(await hasFocusRing(page), 'the focused time shows a ring')
    await page.keyboard.press('ArrowDown')
    await focusIs(page, '10:00 AM')
    // 화살표는 옮기기만 한다: 아직 고르지 않았다
    assert.equal(await page.getByRole('option', { name: '10:00 AM', exact: true }).getAttribute('aria-selected'), 'false')
    await page.keyboard.press('Enter')
    await closed(page)
    await focusOn(page, trigger('start'))
    await named(page, 'start', 'Start, 10:00 AM')
    await sends(page, 'start', '10:00')
    assert.equal(await page.textContent('#picked'), '10:00')
    assert.equal(await page.getAttribute(trigger('start'), 'aria-expanded'), 'false')
    await m.close()
  })

  it('goes to the ends with Home and End, finds a time by typing, and opens with Space', async () => {
    const m = await mount('time-picker')
    const { page } = m
    await tabTo(page, trigger('start'))
    await page.keyboard.press('Space')
    await opened(page)
    await focusIs(page, '9:30 AM')
    await page.keyboard.press('End')
    await focusIs(page, '6:00 PM')
    await page.keyboard.press('Home')
    await focusIs(page, '8:00 AM')
    await page.keyboard.type('1')
    await focusIs(page, '10:00 AM')
    await page.keyboard.press('Space')
    await closed(page)
    await sends(page, 'start', '10:00')
    await m.close()
  })

  it('closes with Escape without changing the time', async () => {
    const m = await mount('time-picker')
    const { page } = m
    await tabTo(page, trigger('start'))
    await page.keyboard.press('Enter')
    await opened(page)
    await focusIs(page, '9:30 AM')
    await page.keyboard.press('ArrowDown')
    await focusIs(page, '10:00 AM')
    await page.keyboard.press('Escape')
    await closed(page)
    await focusOn(page, trigger('start'))
    assert.equal(await page.getAttribute(trigger('start'), 'aria-label'), 'Start, 9:30 AM')
    await sends(page, 'start', '09:30')
    await m.close()
  })

  it('picks a time with the pointer, on rows at least 44 points tall, and submits it', async () => {
    const m = await mount('time-picker')
    const { page } = m
    await page.click(trigger('end'))
    await opened(page)
    const row = page.getByRole('option', { name: '12:15 AM', exact: true })
    // 배치 높이로 잰다: 여는 중인 판의 배율이 그리는 크기는 줄의 크기가 아니다
    const height = await row.evaluate((el) => el.offsetHeight)
    assert.ok(height >= 44, `row height ${height}`)
    await row.click()
    await closed(page)
    await named(page, 'end', 'End, 12:15 AM')
    await page.click('#form button[type=submit]')
    await page.waitForFunction(() => document.querySelector('#sent')?.textContent === '["09:30","00:15",null]')
    await m.close()
  })

  it('shows the chosen time in view when the list opens, on the clock of its locale', async () => {
    const m = await mount('time-picker')
    const { page } = m
    assert.equal(await page.getAttribute(trigger('gb'), 'aria-label'), 'Departure, 14:00')
    await page.click(trigger('gb'))
    await opened(page)
    const chosen = page.getByRole('option', { name: '14:00', exact: true, selected: true })
    assert.equal(await chosen.count(), 1)
    // 15번째 줄은 처음 보이는 높이 밖에 있다: 목록이 스스로 스크롤해 보여 준다
    await page.waitForFunction(() => {
      const list = document.querySelector('[data-tobi=time-picker-list]')
      const row = list?.querySelector('[aria-selected=true]')
      if (!list || !row) return false
      const a = list.getBoundingClientRect()
      const b = row.getBoundingClientRect()
      return list.scrollTop > 0 && b.top >= a.top - 1 && b.bottom <= a.bottom + 1
    }, null, { timeout: 5000 })
    await m.close()
  })

  it('goes back to its default when the form resets, and the disabled one does not open or submit', async () => {
    const m = await mount('time-picker')
    const { page } = m
    await page.click(trigger('start'))
    await opened(page)
    await page.getByRole('option', { name: '11:30 AM', exact: true }).click()
    await sends(page, 'start', '11:30')
    await page.click('#form button[type=reset]')
    await sends(page, 'start', '09:30')
    await named(page, 'start', 'Start, 9:30 AM')
    assert.ok(await page.locator(trigger('off')).isDisabled())
    assert.equal(await page.evaluate(() => new FormData(document.querySelector('#form')).get('off')), null)
    await m.close()
  })

  it('follows the reading direction: the clock sits at the end', async () => {
    for (const [dir, side] of [
      ['ltr', 'right'],
      ['rtl', 'left'],
    ]) {
      const m = await mount('time-picker', { dir })
      assert.equal(await sideOf(m.page, `${trigger('start')} svg`, '#start [data-tobi=time-picker-value]'), side, dir)
      await m.page.click(trigger('start'))
      await opened(m.page)
      // 체크 표시는 줄의 끝: 왼쪽에서 오른쪽 글이면 오른쪽
      assert.equal(await sideOf(m.page, `${POPUP} [aria-selected=true] svg`, `${POPUP} [aria-selected=true]`), side, `${dir} tick`)
      await m.close()
    }
  })

  it('opens without scaling for reduced motion', async () => {
    const moving = await mount('time-picker')
    await moving.page.click(trigger('start'))
    await opened(moving.page)
    assert.match(await styleOf(moving.page, POPUP, 'transition-property'), /scale/)
    await moving.close()
    const still = await mount('time-picker', { reducedMotion: 'reduce' })
    assert.doesNotMatch(await styleOf(still.page, trigger('start'), 'transition-duration'), /[1-9]/)
    await still.page.click(trigger('start'))
    await opened(still.page)
    assert.doesNotMatch(await styleOf(still.page, POPUP, 'transition-property'), /scale/)
    await still.close()
  })

  if (ENGINE === 'chromium')
    it('keeps visible edges and a focus outline in forced colours', async () => {
      const m = await mount('time-picker', { forcedColors: 'active' })
      const { page } = m
      await tabTo(page, trigger('start'))
      assert.equal(await styleOf(page, trigger('start'), 'outline-style'), 'solid')
      await page.keyboard.press('Enter')
      await opened(page)
      assert.equal(await styleOf(page, POPUP, 'border-top-style'), 'solid')
      await m.close()
    })
})
