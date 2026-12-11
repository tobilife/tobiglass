import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, moving } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

describe(`Skeleton (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly (${colorScheme})`, async () => {
      const m = await mount('skeleton', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('says "Loading profile" once and hides the shapes', async () => {
    const m = await mount('skeleton')
    const tree = await m.page.locator('#root').ariaSnapshot()
    assert.match(tree, /- status:[\s\S]*Loading profile/)
    assert.equal((tree.match(/Loading profile/g) ?? []).length, 1)
    assert.doesNotMatch(tree, /- (img|generic) "?skeleton/)
    await m.close()
  })

  it('draws a circle and a box of the sizes given', async () => {
    const m = await mount('skeleton')
    const [circle, box] = await m.page.evaluate(() =>
      [...document.querySelectorAll('#group > [data-tobi=skeleton]')].map((e) => {
        const r = e.getBoundingClientRect()
        return { w: Math.round(r.width), h: Math.round(r.height), radius: getComputedStyle(e).borderTopLeftRadius }
      }),
    )
    assert.deepEqual([circle.w, circle.h], [48, 48])
    assert.equal(circle.radius, '50%')
    assert.deepEqual([box.w, box.h], [200, 120])
    await m.close()
  })

  it('shimmers, and stops for reduced motion', async () => {
    const m = await mount('skeleton')
    assert.ok((await moving(m.page, '#group')) > 0, 'shimmer runs')
    await m.close()
    const still = await mount('skeleton', { reducedMotion: 'reduce' })
    assert.equal(await moving(still.page, '#group'), 0)
    await still.close()
  })
})
