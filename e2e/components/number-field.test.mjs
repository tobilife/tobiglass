import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, sideOf, styleOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const root = (id) => `#${id} [data-tobi=number-field]`
const input = (id) => `${root(id)} input:not([type=hidden])`
const inc = (id) => `${root(id)} [data-tobi=number-field-increment]`
const dec = (id) => `${root(id)} [data-tobi=number-field-decrement]`
const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)

describe(`NumberField (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every control named (${colorScheme})`, async () => {
      const m = await mount('number-field', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a labelled text field between named step buttons', async () => {
    const m = await mount('number-field')
    const tree = await m.page.locator('#qty').ariaSnapshot()
    assert.match(tree, /- button "Decrease"[\s\S]*- textbox "Quantity"[\s\S]*- button "Increase"/)
    assert.match(await m.page.locator('#off').ariaSnapshot(), /- textbox "Seats" \[disabled\]/)
    await m.close()
  })

  it('steps with the arrow keys, Page Up and Down, Home and End', async () => {
    const m = await mount('number-field')
    const { page } = m
    await tabTo(page, input('guests'))
    await page.keyboard.press('ArrowUp')
    assert.equal(await page.inputValue(input('guests')), '2')
    await page.keyboard.press('ArrowDown')
    assert.equal(await page.inputValue(input('guests')), '1')
    await page.keyboard.press('End')
    assert.equal(await page.inputValue(input('guests')), '8')
    assert.ok(await page.locator(inc('guests')).isDisabled(), 'increase stops at the maximum')
    await page.keyboard.press('Home')
    assert.equal(await page.inputValue(input('guests')), '1')
    assert.ok(await page.locator(dec('guests')).isDisabled(), 'decrease stops at the minimum')
    await page.keyboard.press('PageUp')
    // 큰 걸음(10)은 최댓값에서 멈춘다
    assert.equal(await page.inputValue(input('guests')), '8')
    await page.focus(input('qty'))
    await page.keyboard.press('PageUp')
    assert.equal(await page.inputValue(input('qty')), '12')
    await page.keyboard.press('PageDown')
    assert.equal(await page.inputValue(input('qty')), '2')
    await m.close()
  })

  it('steps with the buttons, which keep a 44 point target', async () => {
    const m = await mount('number-field')
    const { page } = m
    await page.click(inc('guests'))
    assert.equal(await page.inputValue(input('guests')), '2')
    await page.click(dec('guests'))
    assert.equal(await page.inputValue(input('guests')), '1')
    for (const s of [inc('guests'), dec('guests')]) {
      const r = await rect(page, s)
      assert.ok(r.width >= 44 && r.height >= 44, JSON.stringify(r))
    }
    await m.close()
  })

  it('rings the whole well while the input has focus', async () => {
    const m = await mount('number-field')
    assert.equal(await styleOf(m.page, root('guests'), 'box-shadow'), 'none')
    await tabTo(m.page, input('guests'))
    assert.notEqual(await styleOf(m.page, root('guests'), 'box-shadow'), 'none')
    await m.close()
  })

  it('submits the number under its Field name, clamped to the range, and nothing when disabled', async () => {
    const m = await mount('number-field')
    const { page } = m
    await tabTo(page, input('qty'))
    await page.keyboard.press('ArrowUp')
    await page.click('#form button[type=submit]')
    assert.equal(await page.textContent('#sent'), '["3",null]')
    // 범위 밖으로 친 값은 칸을 떠날 때 최댓값으로 맞춰진다
    await page.click(input('qty'))
    await page.$eval(input('qty'), (el) => el.select())
    await page.keyboard.type('250')
    await page.keyboard.press('Tab')
    assert.equal(await page.inputValue(input('qty')), '100')
    await page.click('#form button[type=submit]')
    assert.equal(await page.textContent('#sent'), '["100",null]')
    await m.close()
  })

  it('follows the reading direction', async () => {
    for (const [dir, side] of [
      ['ltr', 'left'],
      ['rtl', 'right'],
    ]) {
      const m = await mount('number-field', { dir })
      assert.equal(await sideOf(m.page, dec('guests'), inc('guests')), side, dir)
      await m.close()
    }
  })

  it('stops its transitions for reduced motion', async () => {
    const moving = await mount('number-field')
    assert.match(await styleOf(moving.page, root('guests'), 'transition-duration'), /[1-9]/)
    await moving.close()
    const still = await mount('number-field', { reducedMotion: 'reduce' })
    assert.doesNotMatch(await styleOf(still.page, root('guests'), 'transition-duration'), /[1-9]/)
    assert.doesNotMatch(await styleOf(still.page, inc('guests'), 'transition-duration'), /[1-9]/)
    await still.close()
  })

  if (ENGINE === 'chromium')
    // 강제 색에서는 그림자가 지워진다: 초점은 외곽선으로 보인다
    it('keeps a visible edge and focus outline in forced colours', async () => {
      const m = await mount('number-field', { forcedColors: 'active' })
      assert.notEqual(await styleOf(m.page, root('guests'), 'border-top-style'), 'none')
      assert.equal(await styleOf(m.page, root('guests'), 'outline-style'), 'none')
      await tabTo(m.page, input('guests'))
      assert.equal(await styleOf(m.page, root('guests'), 'outline-style'), 'solid')
      await m.close()
    })
})
