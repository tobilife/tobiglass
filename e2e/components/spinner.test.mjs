import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, moving } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

describe(`Spinner (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every control named (${colorScheme})`, async () => {
      const m = await mount('spinner', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('is a progress bar named Saving, and silent inside a labelled button', async () => {
    const m = await mount('spinner')
    const tree = await m.page.locator('#root').ariaSnapshot()
    assert.match(tree, /- progressbar "Saving"/)
    assert.match(tree, /- button "Uploading"/)
    assert.equal((tree.match(/progressbar/g) ?? []).length, 1)
    await m.close()
  })

  it('takes its size', async () => {
    const m = await mount('spinner')
    const w = await m.page.evaluate(() => document.querySelector('#inside [data-tobi=spinner]').getBoundingClientRect().width)
    assert.equal(Math.round(w), 16)
    await m.close()
  })

  it('turns, and only pulses for reduced motion', async () => {
    const m = await mount('spinner')
    assert.ok((await moving(m.page, '#labelled')) > 0, 'rotates')
    await m.close()
    const still = await mount('spinner', { reducedMotion: 'reduce' })
    assert.equal(await moving(still.page, '#labelled'), 0)
    // 그래도 일하고 있음은 보여야 한다: 투명도만 바뀌는 애니메이션은 남는다
    const fading = await still.page.evaluate(() => document.querySelector('#labelled').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)
    assert.ok(fading > 0, 'still shows activity')
    await still.close()
  })
})
