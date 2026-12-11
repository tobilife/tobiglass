import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, styleOf } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

describe(`Stat (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly (${colorScheme})`, async () => {
      const m = await mount('stat', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads the change as words, not an arrow', async () => {
    const m = await mount('stat')
    const tree = await m.page.locator('#wrap').ariaSnapshot()
    assert.match(tree, /Up 8%/)
    assert.match(tree, /Down 12 ms/)
    await m.close()
  })

  it('lines up its digits and colours a good drop like a good rise', async () => {
    const m = await mount('stat')
    assert.match(await styleOf(m.page, '#revenue [data-tobi=stat-value]', 'font-variant-numeric'), /tabular-nums/)
    assert.equal(
      await styleOf(m.page, '#revenue [data-tobi=stat-delta]', 'color'),
      await styleOf(m.page, '#latency [data-tobi=stat-delta]', 'color'),
    )
    // 좋은 변화와 나쁜 변화는 색이 다르다 (intent를 무시하면 위의 비교만으로는 못 잡는다)
    assert.notEqual(
      await styleOf(m.page, '#revenue [data-tobi=stat-delta]', 'color'),
      await styleOf(m.page, '#churn [data-tobi=stat-delta]', 'color'),
    )
    await m.close()
  })
})
