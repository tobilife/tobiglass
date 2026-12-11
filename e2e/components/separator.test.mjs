import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const box = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)

describe(`Separator (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly (${colorScheme})`, async () => {
      const m = await mount('separator', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('announces a plain separator, hides decorative lines, reads the label', async () => {
    const m = await mount('separator')
    const tree = await m.page.locator('#wrap').ariaSnapshot()
    assert.equal((tree.match(/- separator/g) ?? []).length, 1)
    assert.match(tree, /or/)
    await m.close()
  })

  it('draws a hairline across, a hairline down, and lines either side of its label', async () => {
    const m = await mount('separator')
    const across = await box(m.page, '#plain [data-tobi=separator]')
    assert.ok(across.width >= 290 && across.height <= 1.5 && across.height > 0, JSON.stringify(across))
    const down = await box(m.page, '#tall [data-tobi=separator]')
    assert.ok(down.height >= 38 && down.width <= 1.5 && down.width > 0, JSON.stringify(down))
    const label = await box(m.page, '[data-tobi=separator-label]')
    const lines = await m.page.evaluate(() => [...document.querySelectorAll('#labelled [role=none]')].map((e) => e.getBoundingClientRect().toJSON()))
    assert.equal(lines.length, 2)
    assert.ok(lines[0].right <= label.left && lines[1].left >= label.right, 'label sits between the lines')
    await m.close()
  })
})
