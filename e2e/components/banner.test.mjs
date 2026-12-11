import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

describe(`Banner (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every control named (${colorScheme})`, async () => {
      const m = await mount('banner', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('is a named region a screen reader can jump to', async () => {
    const m = await mount('banner')
    const tree = await m.page.locator('#root').ariaSnapshot()
    assert.match(tree, /- region "Announcement"/)
    assert.match(tree, /- region "Maintenance"/)
    await m.close()
  })

  it('reaches its link, then its dismiss button, by keyboard', async () => {
    const m = await mount('banner')
    await tabTo(m.page, '#banner a')
    await tabTo(m.page, '#banner [data-tobi=banner-dismiss]', 1)
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('Space')
    assert.equal(await m.page.locator('#banner').count(), 0)
    await m.close()
  })

  it('stays at the top while the page scrolls when sticky', async () => {
    const m = await mount('banner')
    await m.page.mouse.wheel(0, 800)
    await m.page.waitForFunction(() => scrollY > 400)
    const top = await m.page.evaluate(() => document.getElementById('banner').getBoundingClientRect().top)
    assert.ok(top >= 0 && top < 40, `top ${top}`)
    await m.close()
  })

  it('puts the dismiss button at the end of the line in both directions', async () => {
    for (const [dir, side] of [['ltr', 'right'], ['rtl', 'left']]) {
      const m = await mount('banner', { dir })
      assert.equal(await sideOf(m.page, '#banner [data-tobi=banner-dismiss]', '#banner a'), side, dir)
      await m.close()
    }
  })
})
