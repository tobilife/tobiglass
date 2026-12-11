import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, sideOf } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

describe(`AvatarGroup (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with the group named (${colorScheme})`, async () => {
      const m = await mount('avatar-group', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a named group that says how many more there are', async () => {
    const m = await mount('avatar-group')
    const tree = await m.page.locator('#wrap').ariaSnapshot()
    assert.match(tree, /- group "Editors"/)
    assert.match(tree, /9 more/)
    assert.doesNotMatch(tree, /\+9/)
    await m.close()
  })

  it('overlaps the faces, first on the start side, and mirrors in RTL', async () => {
    for (const [dir, side] of [['ltr', 'left'], ['rtl', 'right']]) {
      const m = await mount('avatar-group', { dir })
      assert.equal(await sideOf(m.page, '.a-AL', '.a-GH'), side, dir)
      const overlap = await m.page.evaluate(() => {
        const a = document.querySelector('.a-AL').getBoundingClientRect()
        const b = document.querySelector('.a-GH').getBoundingClientRect()
        return Math.min(a.right, b.right) - Math.max(a.left, b.left)
      })
      assert.ok(overlap > 0, `${dir} overlap ${overlap}`)
      await m.close()
    }
  })
})
