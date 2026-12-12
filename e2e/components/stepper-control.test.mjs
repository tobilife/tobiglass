import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, styleOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const root = (id) => `#${id} [data-tobi=stepper-control]`
const spin = (id) => `#${id} [role=spinbutton]`
const inc = (id) => `#${id} [data-tobi=stepper-control-increment]`
const dec = (id) => `#${id} [data-tobi=stepper-control-decrement]`
const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
/** 회전 단추의 aria-valuenow가 `value`가 될 때까지 기다린다 */
const at = (page, id, value) => page.waitForFunction(([s, v]) => document.querySelector(s)?.getAttribute('aria-valuenow') === v, [spin(id), value], { timeout: 5000 })
const submit = async (page) => {
  await page.click('#form button[type=submit]')
  return page.textContent('#sent')
}

describe(`StepperControl (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every control named (${colorScheme})`, async () => {
      const m = await mount('stepper-control', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a named spin button between named step buttons, with no text field', async () => {
    const m = await mount('stepper-control')
    const tree = await m.page.locator('#guests').ariaSnapshot()
    assert.match(tree, /- button "Decrease"[\s\S]*- spinbutton "Guests"[\s\S]*- button "Increase"/)
    assert.doesNotMatch(tree, /textbox/)
    assert.equal(await m.page.locator('#guests input:not([type=hidden])').count(), 0)
    assert.equal(await m.page.getAttribute(spin('guests'), 'aria-valuetext'), '2 guests')
    await m.close()
  })

  it('takes one tab stop with a focus ring and steps with the arrow keys, Page Up and Down, Home and End', async () => {
    const m = await mount('stepper-control')
    const { page } = m
    await tabTo(page, spin('guests'))
    assert.ok(await hasFocusRing(page))
    await page.keyboard.press('ArrowUp')
    await at(page, 'guests', '3')
    assert.equal(await page.getAttribute(spin('guests'), 'aria-valuetext'), '3 guests')
    await page.keyboard.press('ArrowDown')
    await at(page, 'guests', '2')
    await page.keyboard.press('End')
    await at(page, 'guests', '8')
    assert.ok(await page.locator(inc('guests')).isDisabled(), 'increase stops at the maximum')
    await page.keyboard.press('Home')
    await at(page, 'guests', '1')
    assert.ok(await page.locator(dec('guests')).isDisabled(), 'decrease stops at the minimum')
    // 큰 걸음(10)은 최댓값에서 멈춘다
    await page.keyboard.press('PageUp')
    await at(page, 'guests', '8')
    await page.keyboard.press('PageDown')
    await at(page, 'guests', '1')
    // 단추는 탭 순서에 없다: Tab 한 번이면 알약을 떠난다
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => !!document.activeElement?.closest('#guests')), false)
    await m.close()
  })

  it('steps with 44 point halves and announces the new value', async () => {
    const m = await mount('stepper-control')
    const { page } = m
    for (const s of [inc('guests'), dec('guests')]) {
      const r = await rect(page, s)
      assert.ok(r.width >= 44 && r.height >= 44, JSON.stringify(r))
    }
    await page.click(inc('guests'))
    await at(page, 'guests', '3')
    await page.waitForFunction(() => document.querySelector('#guests [role=status]')?.textContent === '3 guests', null, { timeout: 5000 })
    await page.click(dec('guests'))
    await page.click(dec('guests'))
    await at(page, 'guests', '1')
    await page.waitForFunction(() => document.querySelector('#guests [role=status]')?.textContent === '1 guests', null, { timeout: 5000 })
    await m.close()
  })

  it('submits the number under its name, and nothing when disabled', async () => {
    const m = await mount('stepper-control')
    const { page } = m
    assert.equal(await submit(page), '["2",null]')
    await page.click(inc('guests'))
    await at(page, 'guests', '3')
    assert.equal(await submit(page), '["3",null]')
    await m.close()
  })

  it('cannot be focused or stepped when disabled', async () => {
    const m = await mount('stepper-control')
    const { page } = m
    assert.equal(await page.getAttribute(spin('off'), 'tabindex'), '-1')
    assert.equal(await page.getAttribute(spin('off'), 'aria-disabled'), 'true')
    assert.ok(await page.locator(inc('off')).isDisabled())
    await page.click(inc('off'), { force: true })
    assert.equal(await page.getAttribute(spin('off'), 'aria-valuenow'), '3')
    await m.close()
  })

  it('follows the reading direction', async () => {
    for (const [dir, side] of [
      ['ltr', 'left'],
      ['rtl', 'right'],
    ]) {
      const m = await mount('stepper-control', { dir })
      assert.equal(await sideOf(m.page, dec('guests'), inc('guests')), side, dir)
      await m.close()
    }
  })

  it('stops its transitions for reduced motion', async () => {
    const moving = await mount('stepper-control')
    assert.match(await styleOf(moving.page, inc('guests'), 'transition-duration'), /[1-9]/)
    await moving.close()
    const still = await mount('stepper-control', { reducedMotion: 'reduce' })
    assert.doesNotMatch(await styleOf(still.page, inc('guests'), 'transition-duration'), /[1-9]/)
    await still.close()
  })

  if (ENGINE === 'chromium')
    it('keeps a visible edge, divider and focus outline in forced colours', async () => {
      const m = await mount('stepper-control', { forcedColors: 'active' })
      const { page } = m
      assert.notEqual(await styleOf(page, root('guests'), 'border-top-style'), 'none')
      const [divider, text, highlight] = await page.evaluate((s) => {
        const probe = document.createElement('span')
        document.body.append(probe)
        const system = (c) => ((probe.style.color = c), getComputedStyle(probe).color)
        return [getComputedStyle(document.querySelector(s), '::before').backgroundColor, system('CanvasText'), system('Highlight')]
      }, inc('guests'))
      assert.equal(divider, text)
      await tabTo(page, spin('guests'))
      assert.equal(await styleOf(page, spin('guests'), 'outline-style'), 'solid')
      assert.equal(await styleOf(page, spin('guests'), 'outline-color'), highlight)
      await m.close()
    })
})
