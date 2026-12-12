import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const chip = (group, n) => `${group} [data-tobi=chip]:nth-of-type(${n})`
const focusIs = (page, text) => page.waitForFunction((t) => document.activeElement?.textContent === t, text, { timeout: 5000 })
const sends = (page, name, values) => page.waitForFunction(([n, v]) => JSON.stringify(new FormData(document.querySelector('#f')).getAll(n)) === JSON.stringify(v), [name, values], { timeout: 5000 })
const pressedIs = (page, s, v) => page.waitForFunction(([s, v]) => document.querySelector(s)?.getAttribute('aria-pressed') === v, [s, v], { timeout: 5000 })

describe(`ChipGroup (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every group and chip named (${colorScheme})`, async () => {
      const m = await mount('chip-group', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a named group of toggle buttons with the pressed ones marked', async () => {
    const m = await mount('chip-group')
    const tree = await m.page.locator('#cuisine').ariaSnapshot()
    assert.match(tree, /- group "Cuisine":/)
    assert.match(tree, /- button "Thai" \[pressed\]/)
    assert.match(tree, /- button "Korean"\s*$/m)
    assert.match(tree, /- button "Mexican" \[disabled\]/)
    assert.match(await m.page.locator('#price').ariaSnapshot(), /- button "Mid" \[pressed\]/)
    await m.close()
  })

  it('moves with the arrows, Home and End, presses with Space and Enter, and submits the pressed values', async () => {
    const m = await mount('chip-group')
    await tabTo(m.page, '#cuisine [data-tobi=chip]')
    await focusIs(m.page, 'Thai')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('ArrowRight')
    await focusIs(m.page, 'Korean')
    // 화살표는 옮기기만 한다
    assert.equal(await m.page.getAttribute(chip('#cuisine', 2), 'aria-pressed'), 'false')
    await m.page.keyboard.press('Space')
    await sends(m.page, 'cuisine', ['thai', 'korean'])
    await m.page.waitForFunction(() => document.querySelector('#value').textContent === 'thai,korean', null, { timeout: 5000 })
    // 꺼진 칩도 화살표로 닿지만 눌리지 않는다
    await m.page.keyboard.press('ArrowRight')
    await focusIs(m.page, 'Mexican')
    await m.page.keyboard.press('Space')
    assert.equal(await m.page.getAttribute(chip('#cuisine', 3), 'aria-pressed'), 'false')
    // 정해 둔 시간을 기다리지 않는다: 아래에서 보낼 값을 통째로 견주므로 꺼진 칩이 눌렸다면 거기서 걸린다
    await m.page.keyboard.press('End')
    await focusIs(m.page, 'Ethiopian')
    await m.page.keyboard.press('Enter')
    await sends(m.page, 'cuisine', ['thai', 'korean', 'ethiopian'])
    await m.page.keyboard.press('Home')
    await focusIs(m.page, 'Thai')
    await m.page.keyboard.press('Space')
    await sends(m.page, 'cuisine', ['korean', 'ethiopian'])
    // 탭 자리는 묶음마다 하나
    await m.page.keyboard.press('Tab')
    await focusIs(m.page, 'Mid')
    await m.page.keyboard.press('ArrowRight')
    await focusIs(m.page, 'High')
    await m.page.keyboard.press('Space')
    await sends(m.page, 'price', ['high'])
    await pressedIs(m.page, chip('#price', 2), 'false')
    await m.close()
  })

  it('presses by pointer within a 44 point target, and ignores the disabled chip', async () => {
    const m = await mount('chip-group')
    const italian = await rect(m.page, chip('#cuisine', 4))
    assert.ok(italian.height >= 36 && italian.width >= 44, JSON.stringify(italian))
    // 보이는 가장자리 위아래 3px도 칩이 받는다: 44pt 누름 영역
    const hits = await m.page.evaluate(
      ({ x, top, bottom }) => [top - 3, bottom + 3].map((y) => document.elementFromPoint(x, y)?.closest('[data-tobi=chip]')?.textContent ?? null),
      { x: italian.left + italian.width / 2, top: italian.top, bottom: italian.bottom },
    )
    assert.deepEqual(hits, ['Italian', 'Italian'])
    await m.page.mouse.click(italian.left + italian.width / 2, italian.top - 3)
    await sends(m.page, 'cuisine', ['thai', 'italian'])
    const mexican = await rect(m.page, chip('#cuisine', 3))
    await m.page.mouse.click(mexican.left + mexican.width / 2, mexican.top + mexican.height / 2)
    // 정해 둔 시간을 기다리지 않는다: 다음 칩을 누르고 그 값이 보인 뒤에 꺼진 칩이 그대로인지 본다
    await m.page.click(chip('#cuisine', 2))
    await sends(m.page, 'cuisine', ['thai', 'korean', 'italian'])
    assert.equal(await m.page.getAttribute(chip('#cuisine', 3), 'aria-pressed'), 'false')
    await m.close()
  })

  it('wraps onto more rows, grows a check on pressed chips, and draws them in glass', async () => {
    const m = await mount('chip-group')
    const [first, last] = [await rect(m.page, chip('#cuisine', 1)), await rect(m.page, chip('#cuisine', 5))]
    assert.ok(last.top > first.bottom, 'the last chip wraps to a new row')
    const width = (s, v) => m.page.waitForFunction(([s, v]) => parseFloat(getComputedStyle(document.querySelector(s)).width) === v, [s, v], { timeout: 5000 })
    await width(`${chip('#cuisine', 1)} [data-tobi=chip-check]`, 16)
    await width(`${chip('#cuisine', 2)} [data-tobi=chip-check]`, 0)
    await m.page.waitForFunction(() => document.querySelector('#cuisine [data-tobi=chip]')?.hasAttribute('data-tobiglass'), null, { timeout: 5000 })
    await m.close()
  })

  it('returns to its first value when the form resets', async () => {
    const m = await mount('chip-group')
    await m.page.click(chip('#cuisine', 2))
    await m.page.click(chip('#price', 3))
    await sends(m.page, 'cuisine', ['thai', 'korean'])
    await sends(m.page, 'price', ['high'])
    await m.page.click('#reset')
    await sends(m.page, 'cuisine', ['thai'])
    await sends(m.page, 'price', ['mid'])
    await pressedIs(m.page, chip('#cuisine', 2), 'false')
    await pressedIs(m.page, chip('#price', 2), 'true')
    await m.close()
  })

  it('runs right to left: the first chip on the right, ArrowLeft going forward', async () => {
    for (const [dir, side, forward] of [
      ['ltr', 'left', 'ArrowRight'],
      ['rtl', 'right', 'ArrowLeft'],
    ]) {
      const m = await mount('chip-group', { dir })
      assert.equal(await sideOf(m.page, chip('#cuisine', 1), chip('#cuisine', 2)), side, dir)
      await tabTo(m.page, '#cuisine [data-tobi=chip]')
      await focusIs(m.page, 'Thai')
      await m.page.keyboard.press(forward)
      await focusIs(m.page, 'Korean')
      await m.close()
    }
  })

  it('stops the check from growing under reduced motion', async () => {
    const still = /^0s(, 0s)*$/
    const duration = (page) => page.evaluate(() => getComputedStyle(document.querySelector('#cuisine [data-tobi=chip-check]')).transitionDuration)
    const m = await mount('chip-group', { reducedMotion: 'reduce' })
    assert.match(await duration(m.page), still)
    await m.close()
    const n = await mount('chip-group', { reducedMotion: 'no-preference' })
    assert.doesNotMatch(await duration(n.page), still)
    await n.close()
  })

  if (ENGINE === 'chromium')
    it('fills pressed chips with the system highlight in forced colours', async () => {
      const m = await mount('chip-group', { forcedColors: 'active' })
      const [pressed, other, highlight] = await m.page.evaluate(
        ([a, b]) => {
          const probe = document.createElement('span')
          probe.style.backgroundColor = 'Highlight'
          document.body.append(probe)
          const bg = (s) => getComputedStyle(document.querySelector(s)).backgroundColor
          return [bg(a), bg(b), getComputedStyle(probe).backgroundColor]
        },
        [chip('#cuisine', 1), chip('#cuisine', 2)],
      )
      assert.equal(pressed, highlight)
      assert.notEqual(other, highlight)
      await m.close()
    })
})
