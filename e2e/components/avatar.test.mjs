import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, styleOf } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

describe(`Avatar (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every image named (${colorScheme})`, async () => {
      const m = await mount('avatar', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('shows the photo once it loads, named by its alt text', async () => {
    const m = await mount('avatar')
    await m.page.waitForSelector('#loaded [data-tobi=avatar][data-loading-status=loaded]')
    const tree = await m.page.locator('#loaded').ariaSnapshot()
    assert.match(tree, /- img "Ada Lovelace"/)
    assert.equal(await m.page.locator('#loaded img').isVisible(), true)
    await m.close()
  })

  it('keeps the initials when the photo fails, and hides the broken image', async () => {
    const m = await mount('avatar')
    await m.page.waitForSelector('#broken [data-tobi=avatar][data-loading-status=error]')
    // UI SDK는 깨진 사진을 1px, 투명, 읽기 제외로 둔다 (Playwright는 투명한 것도 보인다고 센다)
    assert.equal(await m.page.getAttribute('#broken img', 'aria-hidden'), 'true')
    assert.equal(await m.page.evaluate(() => getComputedStyle(document.querySelector('#broken img')).opacity), '0')
    assert.equal(await m.page.locator('#broken', { hasText: 'GH' }).count(), 1)
    await m.close()
  })

  it('draws the sizes and shapes it was given', async () => {
    const m = await mount('avatar')
    const size = (s) => m.page.evaluate((s) => Math.round(document.querySelector(s).getBoundingClientRect().width), s)
    assert.equal(await size('#broken [data-tobi=avatar]'), 56)
    assert.ok((await size('#loaded [data-tobi=avatar]')) > 40, 'lg is larger than md')
    assert.equal(await styleOf(m.page, '#loaded [data-tobi=avatar]', 'border-top-left-radius'), '50%')
    assert.notEqual(await styleOf(m.page, '#broken [data-tobi=avatar]', 'border-top-left-radius'), '50%')
    await m.close()
  })
})
