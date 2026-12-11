import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

describe(`Breadcrumb (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every control named (${colorScheme})`, async () => {
      const m = await mount('breadcrumb', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('is a breadcrumb landmark whose last item is the current page', async () => {
    const m = await mount('breadcrumb')
    const tree = await m.page.locator('#root').ariaSnapshot()
    assert.match(tree, /- navigation "Breadcrumb":\s*\n\s*- list:/)
    assert.match(tree, /- link "Home"/)
    assert.match(tree, /- img "More pages"/)
    assert.doesNotMatch(tree, /- link "Running shoes"/)
    assert.equal(await m.page.getAttribute('#here', 'aria-current'), 'page')
    await m.close()
  })

  it('moves between links by keyboard with a visible focus ring, and skips the current page', async () => {
    const m = await mount('breadcrumb')
    await tabTo(m.page, '#home')
    assert.ok(await hasFocusRing(m.page))
    await tabTo(m.page, '#men', 1)
    await m.page.keyboard.press('Tab')
    assert.notEqual(await m.page.evaluate(() => document.activeElement?.id), 'here')
    await m.close()
  })

  it('runs from the start side and turns its chevrons in RTL', async () => {
    for (const [dir, side] of [['ltr', 'left'], ['rtl', 'right']]) {
      const m = await mount('breadcrumb', { dir })
      assert.equal(await sideOf(m.page, '#home', '#here'), side, dir)
      const chevron = await m.page.evaluate(() => getComputedStyle(document.querySelectorAll('#crumbs li')[1], '::before').transform)
      if (dir === 'rtl') assert.notEqual(chevron, 'none', 'chevron mirrored')
      else assert.equal(chevron, 'none')
      await m.close()
    }
  })
})
