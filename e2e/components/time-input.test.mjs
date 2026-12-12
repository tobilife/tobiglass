import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, styleOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const root = (id) => `#${id} [data-tobi=time-input]`
const seg = (id, type) => `${root(id)} input[data-type=${type}]`
/** 초점이 `selector`로 옮겨 갈 때까지 기다린다 */
const focusOn = (page, selector) => page.waitForFunction((s) => document.activeElement?.matches(s) ?? false, selector, { timeout: 5000 })
/** 칸의 글이 `text`가 될 때까지 기다린다 */
const reads = (page, selector, text) => page.waitForFunction(([s, t]) => document.querySelector(s)?.value === t, [selector, text], { timeout: 5000 })
/** 폼이 보낼 값이 `value`가 될 때까지 기다린다 */
const sends = (page, name, value) => page.waitForFunction(([n, v]) => new FormData(document.querySelector('#form')).get(n) === v, [name, value], { timeout: 5000 })

describe(`TimeInput (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with the group and every segment named (${colorScheme})`, async () => {
      const m = await mount('time-input', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a named group of hour, minute and AM/PM spin buttons, without AM/PM on a 24 hour clock', async () => {
    const m = await mount('time-input')
    const { page } = m
    assert.match(await page.locator('#start').ariaSnapshot(), /- group "Start"[\s\S]*- spinbutton "hour"[\s\S]*- spinbutton "minute"[\s\S]*- spinbutton "AM\/PM"/)
    assert.equal(await page.locator('#start').getByRole('spinbutton').count(), 3)
    assert.equal(await page.locator('#gb').getByRole('spinbutton').count(), 2)
    assert.equal(await page.inputValue(seg('gb', 'hour')), '18')
    assert.equal(await page.inputValue(seg('start', 'hour')), '09')
    assert.equal(await page.inputValue(seg('start', 'dayPeriod')), 'AM')
    assert.equal(await page.getByRole('spinbutton', { name: 'hour', disabled: true }).count(), 1)
    await m.close()
  })

  it('steps each segment with the arrow keys and moves between them with Left and Right', async () => {
    const m = await mount('time-input')
    const { page } = m
    await tabTo(page, seg('start', 'hour'))
    assert.ok(await hasFocusRing(page), 'the focused segment shows a ring')
    await page.keyboard.press('ArrowUp')
    await reads(page, seg('start', 'hour'), '10')
    await page.waitForFunction(() => document.querySelector('#live')?.textContent === '10:30')
    await page.keyboard.press('ArrowRight')
    await focusOn(page, seg('start', 'minute'))
    await page.keyboard.press('ArrowDown')
    await reads(page, seg('start', 'minute'), '29')
    await page.keyboard.press('ArrowRight')
    await focusOn(page, seg('start', 'dayPeriod'))
    await page.keyboard.press('ArrowUp')
    await reads(page, seg('start', 'dayPeriod'), 'PM')
    await page.waitForFunction(() => document.querySelector('#live')?.textContent === '22:29')
    await page.keyboard.press('ArrowLeft')
    await focusOn(page, seg('start', 'minute'))
    // 버튼 하나 없이 키로 다 된다: Enter는 폼을 보낸다
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => document.querySelector('#sent')?.textContent === '["22:29","",null]')
    await m.close()
  })

  it('takes typed digits, moving on by itself once a segment is full, and submits HH:MM', async () => {
    const m = await mount('time-input')
    const { page } = m
    await tabTo(page, seg('end', 'hour'))
    await page.keyboard.type('2')
    // 2 다음에 올 수 있는 시는 없다: 분으로 넘어간다
    await focusOn(page, seg('end', 'minute'))
    await page.keyboard.type('45')
    await focusOn(page, seg('end', 'dayPeriod'))
    await page.keyboard.type('p')
    await reads(page, seg('end', 'dayPeriod'), 'PM')
    await sends(page, 'end', '14:45')
    await page.click('#form button[type=submit]')
    assert.equal(await page.textContent('#sent'), '["09:30","14:45",null]')
    await m.close()
  })

  it('goes back to its default when the form resets', async () => {
    const m = await mount('time-input')
    const { page } = m
    await tabTo(page, seg('start', 'hour'))
    await page.keyboard.press('ArrowDown')
    await sends(page, 'start', '08:30')
    await page.click('#form button[type=reset]')
    await sends(page, 'start', '09:30')
    await reads(page, seg('start', 'hour'), '09')
    await m.close()
  })

  it('sends a press on the well to the nearest segment', async () => {
    const m = await mount('time-input')
    const { page } = m
    const box = await page.locator(root('start')).boundingBox()
    await page.mouse.click(box.x + 3, box.y + box.height / 2)
    await focusOn(page, seg('start', 'hour'))
    await page.mouse.click(box.x + box.width - 3, box.y + box.height / 2)
    await focusOn(page, seg('start', 'dayPeriod'))
    await m.close()
  })

  it('draws the well in the accent colour while a segment has focus', async () => {
    const m = await mount('time-input')
    const { page } = m
    const before = await styleOf(page, root('start'), 'border-top-color')
    await tabTo(page, seg('start', 'hour'))
    const accent = await styleOf(page, seg('start', 'hour'), 'outline-color')
    assert.notEqual(before, accent)
    await page.waitForFunction(([r, a]) => getComputedStyle(document.querySelector(r)).borderTopColor === a, [root('start'), accent], { timeout: 5000 })
    await m.close()
  })

  it('follows the reading direction: hour first on the right, Left moves on', async () => {
    const m = await mount('time-input', { dir: 'rtl' })
    const { page } = m
    assert.equal(await sideOf(page, seg('start', 'hour'), seg('start', 'minute')), 'right')
    assert.equal(await sideOf(page, seg('start', 'minute'), seg('start', 'dayPeriod')), 'right')
    await tabTo(page, seg('start', 'hour'))
    await page.keyboard.press('ArrowLeft')
    await focusOn(page, seg('start', 'minute'))
    await page.keyboard.press('ArrowRight')
    await focusOn(page, seg('start', 'hour'))
    // 왼쪽 끝을 누르면 마지막 칸(오전/오후)
    const box = await page.locator(root('start')).boundingBox()
    await page.mouse.click(box.x + 3, box.y + box.height / 2)
    await focusOn(page, seg('start', 'dayPeriod'))
    await m.close()
    const ltr = await mount('time-input')
    assert.equal(await sideOf(ltr.page, seg('start', 'hour'), seg('start', 'minute')), 'left')
    await ltr.close()
  })

  it('stops its transitions for reduced motion', async () => {
    const moving = await mount('time-input')
    assert.match(await styleOf(moving.page, root('start'), 'transition-duration'), /[1-9]/)
    await moving.close()
    const still = await mount('time-input', { reducedMotion: 'reduce' })
    assert.doesNotMatch(await styleOf(still.page, root('start'), 'transition-duration'), /[1-9]/)
    assert.doesNotMatch(await styleOf(still.page, seg('start', 'hour'), 'transition-duration'), /[1-9]/)
    await still.close()
  })

  if (ENGINE === 'chromium')
    it('keeps a visible edge and a focus outline in forced colours', async () => {
      const m = await mount('time-input', { forcedColors: 'active' })
      assert.notEqual(await styleOf(m.page, root('start'), 'border-top-style'), 'none')
      await tabTo(m.page, seg('start', 'hour'))
      assert.equal(await styleOf(m.page, seg('start', 'hour'), 'outline-style'), 'solid')
      await m.close()
    })
})
