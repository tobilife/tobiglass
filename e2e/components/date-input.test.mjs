import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, sideOf, styleOf, tabBackTo, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const root = (id) => `#${id} [data-tobi=date-input]`
const seg = (id, type) => `#${id} input[data-type=${type}]`
const types = (page, id) => page.$$eval(`#${id} input[data-type]`, (els) => els.map((el) => el.getAttribute('data-type')))
/** 초점 받은 조각이 `#id` 안의 `type`이 될 때까지 */
const focusOn = (page, id, type) => page.waitForFunction(([id, t]) => document.activeElement?.closest(`#${id}`) != null && document.activeElement.getAttribute('data-type') === t, [id, type], { timeout: 5000 })
const textIs = (page, s, text) => page.waitForFunction(([s, t]) => document.querySelector(s)?.textContent === t, [s, text], { timeout: 5000 })
const system = (page, value) =>
  page.evaluate((v) => {
    const probe = document.createElement('i')
    probe.style.backgroundColor = v
    document.body.append(probe)
    const out = getComputedStyle(probe).backgroundColor
    probe.remove()
    return out
  }, value)

describe(`DateInput (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every segment named (${colorScheme})`, async () => {
      const m = await mount('date-input', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a named group of spinbuttons, one per unit, with the separators hidden', async () => {
    const m = await mount('date-input')
    const tree = await m.page.locator('#due').ariaSnapshot()
    assert.match(tree, /- group "Due date"/)
    assert.match(tree, /- spinbutton "month"[\s\S]*- spinbutton "day"[\s\S]*- spinbutton "year"/i)
    assert.doesNotMatch(tree, /text: \//)
    assert.match(await m.page.locator('#off').ariaSnapshot(), /- spinbutton "month"[^\n]*\[disabled\]/i)
    await m.close()
  })

  it('orders the segments as the locale writes dates', async () => {
    const m = await mount('date-input')
    assert.deepEqual(await types(m.page, 'due'), ['month', 'day', 'year'])
    assert.deepEqual(await types(m.page, 'gb'), ['day', 'month', 'year'])
    await m.close()
  })

  it('fills from typed digits, moving on as each segment is done', async () => {
    const m = await mount('date-input')
    const { page } = m
    await tabTo(page, seg('empty', 'month'))
    await page.keyboard.type('10')
    await focusOn(page, 'empty', 'day')
    await page.keyboard.type('16')
    await focusOn(page, 'empty', 'year')
    await page.keyboard.type('2026')
    await textIs(page, '#value', '2026-10-16')
    assert.equal(await page.inputValue(seg('empty', 'month')), '10')
    await m.close()
  })

  it('steps with the arrow keys, Home and End, moves with left and right, and clears with Backspace', async () => {
    const m = await mount('date-input')
    const { page } = m
    await tabTo(page, seg('empty', 'month'))
    await page.keyboard.type('10162026')
    await textIs(page, '#value', '2026-10-16')
    await page.keyboard.press('ArrowLeft')
    await focusOn(page, 'empty', 'day')
    await page.keyboard.press('ArrowUp')
    await textIs(page, '#value', '2026-10-17')
    await page.keyboard.press('ArrowDown')
    await textIs(page, '#value', '2026-10-16')
    await page.keyboard.press('End')
    await textIs(page, '#value', '2026-10-31')
    await page.keyboard.press('Home')
    await textIs(page, '#value', '2026-10-01')
    await page.keyboard.press('Backspace')
    await textIs(page, '#value', 'null')
    assert.equal(await page.inputValue(seg('empty', 'day')), '')
    assert.equal(await page.getAttribute(seg('empty', 'day'), 'aria-valuetext'), 'Empty')
    // 빈 조각에서 Backspace는 앞 조각으로 간다
    await page.keyboard.press('Backspace')
    await focusOn(page, 'empty', 'month')
    await page.keyboard.press('ArrowRight')
    await focusOn(page, 'empty', 'day')
    await m.close()
  })

  it('focuses the nearest segment when the well is clicked', async () => {
    const m = await mount('date-input')
    const { page } = m
    const box = await page.locator(root('due')).boundingBox()
    await page.mouse.click(box.x + box.width - 3, box.y + box.height / 2)
    await focusOn(page, 'due', 'year')
    await page.mouse.click(box.x + 3, box.y + box.height / 2)
    await focusOn(page, 'due', 'month')
    await m.close()
  })

  it('rings the whole well and fills the segment being typed in', async () => {
    const m = await mount('date-input')
    const { page } = m
    assert.equal(await styleOf(page, root('due'), 'box-shadow'), 'none')
    await tabTo(page, seg('due', 'month'))
    await page.waitForFunction((s) => getComputedStyle(document.querySelector(s)).boxShadow !== 'none', root('due'))
    await page.waitForFunction((s) => getComputedStyle(document.querySelector(s)).backgroundColor !== 'rgba(0, 0, 0, 0)', seg('due', 'month'))
    assert.equal(await styleOf(page, seg('due', 'day'), 'background-color'), 'rgba(0, 0, 0, 0)')
    await m.close()
  })

  it('submits the ISO date under its name, and nothing when disabled', async () => {
    const m = await mount('date-input')
    const { page } = m
    await page.click('#form button[type=submit]')
    await textIs(page, '#sent', '["2026-10-16",null]')
    // 보내기 단추에서 뒤로: 날짜 칸은 단추 앞에 있다 (WebKit은 누른 단추에 초점을 주지 않으니 직접 준다)
    await page.focus('#form button[type=submit]')
    await tabBackTo(page, seg('due', 'month'))
    await page.keyboard.press('ArrowUp')
    await page.waitForFunction((s) => document.querySelector(s).value === '11', seg('due', 'month'))
    await page.click('#form button[type=submit]')
    await textIs(page, '#sent', '["2026-11-16",null]')
    await m.close()
  })

  it('follows the reading direction', async () => {
    for (const [dir, side] of [
      ['ltr', 'left'],
      ['rtl', 'right'],
    ]) {
      const m = await mount('date-input', { dir })
      const { page } = m
      assert.equal(await sideOf(page, seg('due', 'month'), seg('due', 'year')), side, dir)
      await tabTo(page, seg('due', 'day'))
      // 화살표는 보이는 쪽으로: RTL에서 왼쪽은 다음 조각(연)
      await page.keyboard.press('ArrowLeft')
      await focusOn(page, 'due', dir === 'rtl' ? 'year' : 'month')
      await m.close()
    }
  })

  it('stops its transitions for reduced motion', async () => {
    const moving = await mount('date-input')
    assert.match(await styleOf(moving.page, root('due'), 'transition-duration'), /[1-9]/)
    assert.match(await styleOf(moving.page, seg('due', 'day'), 'transition-duration'), /[1-9]/)
    await moving.close()
    const still = await mount('date-input', { reducedMotion: 'reduce' })
    assert.doesNotMatch(await styleOf(still.page, root('due'), 'transition-duration'), /[1-9]/)
    assert.doesNotMatch(await styleOf(still.page, seg('due', 'day'), 'transition-duration'), /[1-9]/)
    await still.close()
  })

  if (ENGINE === 'chromium')
    // 강제 색에서는 그림자가 지워진다: 칸은 외곽선, 치는 조각은 Highlight로 보인다
    it('keeps a visible edge, focus outline and typed segment in forced colours', async () => {
      const m = await mount('date-input', { forcedColors: 'active' })
      const { page } = m
      assert.notEqual(await styleOf(page, root('due'), 'border-top-style'), 'none')
      assert.equal(await styleOf(page, root('due'), 'outline-style'), 'none')
      await tabTo(page, seg('due', 'month'))
      assert.equal(await styleOf(page, root('due'), 'outline-style'), 'solid')
      const highlight = await system(page, 'Highlight')
      await page.waitForFunction(([s, c]) => getComputedStyle(document.querySelector(s)).backgroundColor === c, [seg('due', 'month'), highlight], { timeout: 5000 })
      await m.close()
    })
})
