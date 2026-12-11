import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, styleOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

describe(`Alert (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every control named (${colorScheme})`, async () => {
      const m = await mount('alert', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('exposes urgent, calm and quiet alerts with the right roles', async () => {
    const m = await mount('alert')
    const tree = await m.page.locator('#root').ariaSnapshot()
    assert.match(tree, /- alert:[\s\S]*Payment failed/)
    assert.match(tree, /- status:[\s\S]*Saved/)
    assert.match(tree, /- note:[\s\S]*Drafts are kept/)
    assert.match(tree, /- button "Dismiss"/)
    await m.close()
  })

  it('dismisses from the keyboard with a visible focus ring, after its own actions', async () => {
    const m = await mount('alert')
    await tabTo(m.page, '#retry')
    await tabTo(m.page, '#danger [data-tobi=alert-dismiss]', 2)
    assert.ok(await hasFocusRing(m.page), 'focus ring on the dismiss button')
    await m.page.keyboard.press('Enter')
    assert.equal(await m.page.locator('#danger').count(), 0)
    await m.close()
  })

  it('puts the dismiss button at the end of the line in both directions', async () => {
    for (const [dir, side] of [['ltr', 'right'], ['rtl', 'left']]) {
      const m = await mount('alert', { dir })
      assert.equal(await sideOf(m.page, '#danger [data-tobi=alert-dismiss]', '#danger [data-tobi=alert-title]'), side, dir)
      await m.close()
    }
  })

  it('tells the tones apart with more than colour: each has its own icon', async () => {
    const m = await mount('alert')
    const icons = await m.page.evaluate(() => [...document.querySelectorAll('[data-tobi=alert-icon] svg')].map((s) => s.innerHTML))
    assert.equal(icons.length, 2)
    assert.notEqual(icons[0], icons[1])
    await m.close()
  })

  if (ENGINE === 'chromium')
    // 강제 색은 Playwright가 Chromium에서만 흉내 낸다
    it('keeps a visible edge in forced colours', async () => {
      const m = await mount('alert', { forcedColors: 'active' })
      assert.notEqual(await styleOf(m.page, '#danger', 'border-top-style'), 'none')
      await m.close()
    })
})
