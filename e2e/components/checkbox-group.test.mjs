import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const PARENT = '#toppings [data-tobi=checkbox-group-item]'
/** '모두 고르기' 아래 n번째 줄 (줄마다 숨은 입력칸이 뒤따르므로 button 순서로 센다) */
const row = (group, n) => `${group} [data-tobi=checkbox-group-items] > button:nth-of-type(${n})`
/** 초점 받은 줄의 제목 */
const focused = (page) => page.evaluate(() => document.activeElement?.querySelector('.title')?.textContent ?? '')
const checkedIs = (page, selector, state) => page.waitForFunction(([s, v]) => document.querySelector(s)?.getAttribute('aria-checked') === v, [selector, state], { timeout: 5000 })
/** 폼이 보낼 값들이 `values`가 될 때까지 기다린다 */
const sends = (page, name, values) => page.waitForFunction(([n, v]) => JSON.stringify(new FormData(document.querySelector('#f')).getAll(n)) === JSON.stringify(v), [name, values], { timeout: 5000 })
/** aria-describedby가 가리키는 글 */
const description = (page, s) => page.evaluate((s) => (document.querySelector(s).getAttribute('aria-describedby') ?? '').split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ').trim(), s)
const dashOffset = (page, s, value) => page.waitForFunction(([s, v]) => parseFloat(getComputedStyle(document.querySelector(s)).strokeDashoffset) === v, [s, value], { timeout: 5000 })

describe(`CheckboxGroup (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every group and checkbox named (${colorScheme})`, async () => {
      const m = await mount('checkbox-group', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as named groups of checkboxes, with "select all" mixed and the descriptions linked', async () => {
    const m = await mount('checkbox-group')
    const tree = await m.page.locator('#toppings').ariaSnapshot()
    assert.match(tree, /- group "Toppings":/)
    assert.match(tree, /- checkbox "All toppings" \[checked=mixed\]/)
    assert.match(tree, /- checkbox "Cheese" \[checked\]/)
    assert.match(tree, /- checkbox "Ham"(?::.*)?$/m)
    assert.match(await m.page.locator('#alerts').ariaSnapshot(), /- checkbox "Text message" \[disabled\]/)
    assert.equal(await description(m.page, '#toppings [role=group]'), 'Pick as many as you like.')
    assert.equal(await description(m.page, row('#toppings', 2)), 'Smoked, from the farm shop')
    // '모두 고르기'는 자기가 다루는 줄들을 가리킨다
    await m.page.waitForFunction(
      (s) => {
        const ids = (document.querySelector(s).getAttribute('aria-controls') ?? '').split(/\s+/)
        return ids.map((id) => document.getElementById(id)?.querySelector('.title')?.textContent).join() === 'Cheese,Ham,Olives'
      },
      PARENT,
      { timeout: 5000 },
    )
    await m.close()
  })

  it('checks all, none and some from the keyboard, with a focus ring, and submits the checked values', async () => {
    const m = await mount('checkbox-group')
    await tabTo(m.page, PARENT)
    assert.equal(await focused(m.page), 'All toppings')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('Space')
    await checkedIs(m.page, PARENT, 'true')
    await sends(m.page, 'toppings', ['cheese', 'ham', 'olives'])
    await m.page.waitForFunction(() => document.querySelector('#value').textContent === 'cheese,ham,olives', null, { timeout: 5000 })
    await m.page.keyboard.press('Space')
    await checkedIs(m.page, PARENT, 'false')
    await sends(m.page, 'toppings', [])
    // 줄마다 탭 자리 하나, 표시 순서대로
    await m.page.keyboard.press('Tab')
    assert.equal(await focused(m.page), 'Cheese')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('Tab')
    assert.equal(await focused(m.page), 'Ham')
    await m.page.keyboard.press('Space')
    await checkedIs(m.page, row('#toppings', 2), 'true')
    await checkedIs(m.page, PARENT, 'mixed')
    await sends(m.page, 'toppings', ['ham'])
    await m.page.keyboard.press('Tab')
    assert.equal(await focused(m.page), 'Olives')
    // 다음 묶음으로, 꺼진 줄은 건너뛴다
    await m.page.keyboard.press('Tab')
    assert.equal(await focused(m.page), 'Email')
    await m.page.keyboard.press('Tab')
    assert.equal(await focused(m.page), 'Push')
    await m.close()
  })

  it('toggles from anywhere on a 44 point row, and ignores the disabled one', async () => {
    const m = await mount('checkbox-group')
    const ham = await rect(m.page, row('#toppings', 2))
    assert.ok(ham.height >= 44, JSON.stringify(ham))
    // 설명 글을 눌러도 줄이 받는다
    const desc = await rect(m.page, `${row('#toppings', 2)} .desc`)
    await m.page.mouse.click(desc.left + desc.width / 2, desc.top + desc.height / 2)
    await checkedIs(m.page, row('#toppings', 2), 'true')
    await sends(m.page, 'toppings', ['cheese', 'ham'])
    // 글 끝 쪽 빈 곳도 줄이다
    const olives = await rect(m.page, row('#toppings', 3))
    assert.ok(olives.height >= 44, JSON.stringify(olives))
    await m.page.mouse.click(olives.right - 6, olives.top + olives.height / 2)
    await sends(m.page, 'toppings', ['cheese', 'ham', 'olives'])
    await checkedIs(m.page, PARENT, 'true')
    const sms = await rect(m.page, row('#alerts', 2))
    await m.page.mouse.click(sms.left + sms.width / 2, sms.top + sms.height / 2)
    // 정해 둔 시간을 기다리지 않는다: 그다음 줄을 누르고 그 변화가 보인 뒤에 꺼진 줄이 그대로인지 본다
    const push = await rect(m.page, row('#alerts', 3))
    await m.page.mouse.click(push.left + push.width / 2, push.top + push.height / 2)
    await sends(m.page, 'alerts', ['email', 'push'])
    assert.equal(await m.page.getAttribute(row('#alerts', 2), 'aria-checked'), 'false')
    await m.close()
  })

  it('draws the check, the dash for mixed, and glass boxes unless glass is off', async () => {
    const m = await mount('checkbox-group')
    await dashOffset(m.page, `${row('#toppings', 1)} .check`, 0)
    await dashOffset(m.page, `${row('#toppings', 2)} .check`, 1)
    await dashOffset(m.page, `${PARENT} .dash`, 0)
    await dashOffset(m.page, `${PARENT} .check`, 1)
    await m.page.waitForFunction(() => document.querySelector('#toppings .box')?.hasAttribute('data-tobiglass'), null, { timeout: 5000 })
    assert.equal(await m.page.evaluate(() => document.querySelector('#alerts .box').hasAttribute('data-tobiglass')), false)
    await m.close()
  })

  it('runs right to left: the box on the right of its title, the rows indented from the right', async () => {
    for (const [dir, side] of [
      ['ltr', 'left'],
      ['rtl', 'right'],
    ]) {
      const m = await mount('checkbox-group', { dir })
      assert.equal(await sideOf(m.page, `${row('#toppings', 1)} .lid`, `${row('#toppings', 1)} .title`), side, dir)
      assert.equal(await sideOf(m.page, `${PARENT} .lid`, `${row('#toppings', 1)} .lid`), side, dir)
      await m.close()
    }
  })

  it('stops the check from drawing itself in under reduced motion', async () => {
    const still = /^0s(, 0s)*$/
    const duration = (page) => page.evaluate(() => getComputedStyle(document.querySelector('#toppings .check')).transitionDuration)
    const m = await mount('checkbox-group', { reducedMotion: 'reduce' })
    assert.match(await duration(m.page), still)
    await m.close()
    const n = await mount('checkbox-group', { reducedMotion: 'no-preference' })
    assert.doesNotMatch(await duration(n.page), still)
    await n.close()
  })

  if (ENGINE === 'chromium')
    it('fills checked boxes with the system highlight in forced colours', async () => {
      const m = await mount('checkbox-group', { forcedColors: 'active' })
      const [checked, unchecked, highlight] = await m.page.evaluate(
        ([a, b]) => {
          const probe = document.createElement('span')
          probe.style.backgroundColor = 'Highlight'
          document.body.append(probe)
          const bg = (s) => getComputedStyle(document.querySelector(s)).backgroundColor
          return [bg(`${a} .box`), bg(`${b} .box`), getComputedStyle(probe).backgroundColor]
        },
        [row('#toppings', 1), row('#toppings', 2)],
      )
      assert.equal(checked, highlight)
      assert.notEqual(unchecked, highlight)
      await m.close()
    })
})
