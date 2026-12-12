import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
/** n번째 카드 (카드마다 숨은 라디오가 뒤따르므로 button 순서로 센다) */
const card = (group, n) => `${group} [role=radiogroup] > button:nth-of-type(${n})`
const focusIs = (page, title) => page.waitForFunction((t) => document.activeElement?.querySelector('.title')?.textContent === t, title, { timeout: 5000 })
const shows = (page, text) => page.waitForFunction((t) => document.querySelector('#value')?.textContent === t, text, { timeout: 5000 })
const sends = (page, name, value) => page.waitForFunction(([n, v]) => new FormData(document.querySelector('#f')).get(n) === v, [name, value], { timeout: 5000 })
const description = (page, s) => page.evaluate((s) => (document.querySelector(s).getAttribute('aria-describedby') ?? '').split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ').trim(), s)
const dashOffset = (page, s, value) => page.waitForFunction(([s, v]) => parseFloat(getComputedStyle(document.querySelector(s)).strokeDashoffset) === v, [s, value], { timeout: 5000 })

describe(`RadioCards (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every group and card named (${colorScheme})`, async () => {
      const m = await mount('radio-cards', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a named radio group whose cards are named by their titles and described by their text', async () => {
    const m = await mount('radio-cards')
    const tree = await m.page.locator('#plans').ariaSnapshot()
    assert.match(tree, /- radiogroup "Plan":/)
    assert.match(tree, /- radio "Team" \[checked\]/)
    assert.match(tree, /- radio "Starter"(?::.*)?$/m)
    assert.match(tree, /- radio "Business" \[disabled\]/)
    assert.equal(await description(m.page, card('#plans', 2)), 'Up to ten people')
    await m.close()
  })

  it('moves and checks with the arrow keys, skipping the disabled card, with one tab stop and a focus ring', async () => {
    const m = await mount('radio-cards')
    await tabTo(m.page, '#plans [role=radio]')
    await focusIs(m.page, 'Team')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('ArrowRight')
    await focusIs(m.page, 'Enterprise')
    await shows(m.page, 'enterprise')
    await sends(m.page, 'plan', 'enterprise')
    assert.equal(await m.page.getAttribute(card('#plans', 4), 'aria-checked'), 'true')
    await m.page.keyboard.press('ArrowRight')
    await focusIs(m.page, 'Starter')
    await sends(m.page, 'plan', 'starter')
    await m.page.keyboard.press('ArrowLeft')
    await focusIs(m.page, 'Enterprise')
    await m.page.keyboard.press('ArrowUp')
    await focusIs(m.page, 'Team')
    await sends(m.page, 'plan', 'team')
    await m.page.keyboard.press('ArrowDown')
    await focusIs(m.page, 'Enterprise')
    await m.page.keyboard.press('Tab')
    assert.equal(await m.page.evaluate(() => !!document.activeElement?.closest('#plans')), false)
    assert.equal(await m.page.evaluate(() => !!document.activeElement?.closest('#plain')), true)
    await m.close()
  })

  it('checks from anywhere on the card, even its padding, and ignores the disabled one', async () => {
    const m = await mount('radio-cards')
    const starter = await rect(m.page, card('#plans', 1))
    assert.ok(starter.height >= 44 && starter.width >= 44, JSON.stringify(starter))
    await m.page.mouse.click(starter.left + 10, starter.bottom - 10)
    await shows(m.page, 'starter')
    await sends(m.page, 'plan', 'starter')
    const business = await rect(m.page, card('#plans', 3))
    await m.page.mouse.click(business.left + business.width / 2, business.top + business.height / 2)
    // 정해 둔 시간을 기다리지 않는다: 다음 카드를 누르고 그 변화가 보인 뒤에 꺼진 카드가 고르지 않은 채인지 본다
    const enterprise = await rect(m.page, card('#plans', 4))
    await m.page.mouse.click(enterprise.left + enterprise.width / 2, enterprise.top + enterprise.height / 2)
    await shows(m.page, 'enterprise')
    assert.equal(await m.page.getAttribute(card('#plans', 3), 'aria-checked'), 'false')
    await m.close()
  })

  it('draws the check on the chosen card only, and glass cards unless glass is off', async () => {
    const m = await mount('radio-cards')
    await dashOffset(m.page, `${card('#plans', 2)} path`, 0)
    await dashOffset(m.page, `${card('#plans', 1)} path`, 1)
    const fill = (s) => m.page.evaluate((s) => getComputedStyle(document.querySelector(s)).backgroundColor, s)
    assert.notEqual(await fill(`${card('#plans', 2)} .mark`), await fill(`${card('#plans', 1)} .mark`))
    await m.page.waitForFunction(() => document.querySelector('#plans [role=radio]')?.hasAttribute('data-tobiglass'), null, { timeout: 5000 })
    assert.equal(await m.page.evaluate(() => document.querySelector('#plain [role=radio]').hasAttribute('data-tobiglass')), false)
    await m.close()
  })

  it('runs right to left: the first card on the right, the check at the start corner, ArrowLeft going forward', async () => {
    for (const [dir, side, mark, forward] of [
      ['ltr', 'left', 'right', 'ArrowRight'],
      ['rtl', 'right', 'left', 'ArrowLeft'],
    ]) {
      const m = await mount('radio-cards', { dir })
      assert.equal(await sideOf(m.page, card('#plans', 1), card('#plans', 2)), side, dir)
      assert.equal(await sideOf(m.page, `${card('#plans', 2)} .mark`, `${card('#plans', 2)} .title`), mark, dir)
      await tabTo(m.page, '#plans [role=radio]')
      await m.page.keyboard.press(forward)
      await focusIs(m.page, 'Enterprise')
      await shows(m.page, 'enterprise')
      await m.close()
    }
  })

  it('stops the check from drawing itself in under reduced motion', async () => {
    const still = /^0s(, 0s)*$/
    const duration = (page) => page.evaluate(() => getComputedStyle(document.querySelector('#plans [role=radio] path')).transitionDuration)
    const m = await mount('radio-cards', { reducedMotion: 'reduce' })
    assert.match(await duration(m.page), still)
    await m.close()
    const n = await mount('radio-cards', { reducedMotion: 'no-preference' })
    assert.doesNotMatch(await duration(n.page), still)
    await n.close()
  })

  if (ENGINE === 'chromium')
    it('outlines the chosen card in the system highlight in forced colours', async () => {
      const m = await mount('radio-cards', { forcedColors: 'active' })
      const [chosen, other, highlight] = await m.page.evaluate(
        ([a, b]) => {
          const probe = document.createElement('span')
          probe.style.color = 'Highlight'
          document.body.append(probe)
          const edge = (s) => getComputedStyle(document.querySelector(s)).borderTopColor
          return [edge(a), edge(b), getComputedStyle(probe).color]
        },
        [card('#plans', 2), card('#plans', 1)],
      )
      assert.equal(chosen, highlight)
      assert.notEqual(other, highlight)
      await m.close()
    })
})
