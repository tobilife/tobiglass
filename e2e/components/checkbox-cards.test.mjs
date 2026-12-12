import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
/** n번째 카드 (카드마다 숨은 입력칸이 뒤따르므로 button 순서로 센다) */
const card = (group, n) => `${group} [role=group] > button:nth-of-type(${n})`
const focused = (page) => page.evaluate(() => document.activeElement?.querySelector('.title')?.textContent ?? '')
const sends = (page, values) => page.waitForFunction((v) => JSON.stringify(new FormData(document.querySelector('#f')).getAll('addons')) === JSON.stringify(v), values, { timeout: 5000 })
const shows = (page, text) => page.waitForFunction((t) => document.querySelector('#value')?.textContent === t, text, { timeout: 5000 })
const description = (page, s) => page.evaluate((s) => (document.querySelector(s).getAttribute('aria-describedby') ?? '').split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ').trim(), s)
const dashOffset = (page, s, value) => page.waitForFunction(([s, v]) => parseFloat(getComputedStyle(document.querySelector(s)).strokeDashoffset) === v, [s, value], { timeout: 5000 })

describe(`CheckboxCards (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every group and card named (${colorScheme})`, async () => {
      const m = await mount('checkbox-cards', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a named group of checkboxes named by their titles and described by their text', async () => {
    const m = await mount('checkbox-cards')
    const tree = await m.page.locator('#addons').ariaSnapshot()
    assert.match(tree, /- group "Add-ons":/)
    assert.match(tree, /- checkbox "Backups" \[checked\]/)
    assert.match(tree, /- checkbox "Priority support"(?::.*)?$/m)
    assert.match(tree, /- checkbox "Custom domain" \[disabled\]/)
    assert.equal(await description(m.page, card('#addons', 2)), 'An answer within the hour')
    await m.close()
  })

  it('toggles each card with Space, one tab stop each, skipping the disabled card, and submits them all', async () => {
    const m = await mount('checkbox-cards')
    await tabTo(m.page, '#addons [role=checkbox]')
    assert.equal(await focused(m.page), 'Backups')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('Tab')
    assert.equal(await focused(m.page), 'Priority support')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('Space')
    await sends(m.page, ['backups', 'support'])
    await shows(m.page, 'backups,support')
    assert.equal(await m.page.getAttribute(card('#addons', 2), 'aria-checked'), 'true')
    // 화살표는 카드를 옮기지 않는다: 저마다 탭 자리다
    await m.page.keyboard.press('ArrowRight')
    assert.equal(await focused(m.page), 'Priority support')
    await m.page.keyboard.press('Tab')
    assert.equal(await focused(m.page), 'Single sign-on')
    await m.page.keyboard.press('Space')
    await sends(m.page, ['backups', 'support', 'sso'])
    await m.page.keyboard.press('Space')
    await sends(m.page, ['backups', 'support'])
    await m.close()
  })

  it('toggles from anywhere on the card, and ignores the disabled one', async () => {
    const m = await mount('checkbox-cards')
    const backups = await rect(m.page, card('#addons', 1))
    assert.ok(backups.height >= 44 && backups.width >= 44, JSON.stringify(backups))
    await m.page.mouse.click(backups.left + 10, backups.bottom - 10)
    await sends(m.page, [])
    const desc = await rect(m.page, `${card('#addons', 2)} .desc`)
    await m.page.mouse.click(desc.left + desc.width / 2, desc.top + desc.height / 2)
    await sends(m.page, ['support'])
    const domain = await rect(m.page, card('#addons', 3))
    await m.page.mouse.click(domain.left + domain.width / 2, domain.top + domain.height / 2)
    // 정해 둔 시간을 기다리지 않는다: 다음 카드를 누르고 그 변화가 보인 뒤에 꺼진 카드가 그대로인지 본다
    const sso = await rect(m.page, card('#addons', 4))
    await m.page.mouse.click(sso.left + sso.width / 2, sso.top + sso.height / 2)
    await sends(m.page, ['support', 'sso'])
    assert.equal(await m.page.getAttribute(card('#addons', 3), 'aria-checked'), 'false')
    await m.close()
  })

  it('draws the check on checked cards only, and glass cards unless glass is off', async () => {
    const m = await mount('checkbox-cards')
    await dashOffset(m.page, `${card('#addons', 1)} path`, 0)
    await dashOffset(m.page, `${card('#addons', 2)} path`, 1)
    await m.page.waitForFunction(() => document.querySelector('#addons [role=checkbox]')?.hasAttribute('data-tobiglass'), null, { timeout: 5000 })
    assert.equal(await m.page.evaluate(() => document.querySelector('#plain [role=checkbox]').hasAttribute('data-tobiglass')), false)
    await m.close()
  })

  it('runs right to left: the first card on the right and the check at the start corner', async () => {
    for (const [dir, side, mark] of [
      ['ltr', 'left', 'right'],
      ['rtl', 'right', 'left'],
    ]) {
      const m = await mount('checkbox-cards', { dir })
      assert.equal(await sideOf(m.page, card('#addons', 1), card('#addons', 2)), side, dir)
      assert.equal(await sideOf(m.page, `${card('#addons', 1)} .mark`, `${card('#addons', 1)} .title`), mark, dir)
      await m.close()
    }
  })

  it('stops the check from drawing itself in under reduced motion', async () => {
    const still = /^0s(, 0s)*$/
    const duration = (page) => page.evaluate(() => getComputedStyle(document.querySelector('#addons [role=checkbox] path')).transitionDuration)
    const m = await mount('checkbox-cards', { reducedMotion: 'reduce' })
    assert.match(await duration(m.page), still)
    await m.close()
    const n = await mount('checkbox-cards', { reducedMotion: 'no-preference' })
    assert.doesNotMatch(await duration(n.page), still)
    await n.close()
  })

  if (ENGINE === 'chromium')
    it('outlines checked cards in the system highlight in forced colours', async () => {
      const m = await mount('checkbox-cards', { forcedColors: 'active' })
      const [checked, other, highlight] = await m.page.evaluate(
        ([a, b]) => {
          const probe = document.createElement('span')
          probe.style.color = 'Highlight'
          document.body.append(probe)
          const edge = (s) => getComputedStyle(document.querySelector(s)).borderTopColor
          return [edge(a), edge(b), getComputedStyle(probe).color]
        },
        [card('#addons', 1), card('#addons', 2)],
      )
      assert.equal(checked, highlight)
      assert.notEqual(other, highlight)
      await m.close()
    })
})
