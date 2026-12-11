import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

describe(`EmptyState (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly (${colorScheme})`, async () => {
      const m = await mount('empty-state', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a heading, a sentence and an action, without the picture', async () => {
    const m = await mount('empty-state')
    const tree = await m.page.locator('#empty').ariaSnapshot()
    assert.match(tree, /- heading "No messages" \[level=2\]/)
    assert.match(tree, /- paragraph: New mail shows up here\./)
    assert.match(tree, /- button "Compose"/)
    assert.doesNotMatch(tree, /img/)
    await tabTo(m.page, '#compose')
    await m.close()
  })

  it('centres its content', async () => {
    const m = await mount('empty-state')
    const [outer, title] = await m.page.evaluate(() => ['#empty', '[data-tobi=empty-state-title]'].map((s) => document.querySelector(s).getBoundingClientRect().toJSON()))
    const mid = (r) => r.left + r.width / 2
    assert.ok(Math.abs(mid(outer) - mid(title)) < 2, `${mid(outer)} vs ${mid(title)}`)
    await m.close()
  })
})
