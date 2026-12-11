import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const size = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)

describe(`IconButton (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every button named (${colorScheme})`, async () => {
      const m = await mount('icon-button', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('is named by its label alone', async () => {
    const m = await mount('icon-button')
    const tree = await m.page.locator('#root').ariaSnapshot()
    assert.match(tree, /- button "Share"/)
    assert.match(tree, /- button "Share disabled" \[disabled\]/)
    await m.close()
  })

  it('works from the keyboard with a visible focus ring', async () => {
    const m = await mount('icon-button')
    await tabTo(m.page, '#md button')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('Enter')
    await m.page.keyboard.press('Space')
    assert.equal(await m.page.textContent('#count'), '2')
    await m.close()
  })

  it('gives a 44 point target, even when the small one looks smaller', async () => {
    const m = await mount('icon-button')
    const md = await size(m.page, '#md button')
    assert.ok(md.width >= 44 && md.height >= 44, JSON.stringify(md))
    const sm = await size(m.page, '#sm button')
    assert.ok(sm.width < 44, 'small draws smaller')
    // 보이는 것보다 넓은 누름 영역: 버튼 가장자리 바깥 6px을 눌러도 버튼이 받는다
    const hit = await m.page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('button') != null, { x: sm.left - 4, y: sm.top + sm.height / 2 })
    assert.ok(hit, 'hit area extends past the drawn edge')
    await m.close()
  })

  it('skips the disabled one by keyboard', async () => {
    const m = await mount('icon-button')
    await tabTo(m.page, '#sm button')
    await m.page.keyboard.press('Tab')
    assert.equal(await m.page.evaluate(() => document.activeElement?.closest('#off')), null)
    await m.close()
  })

  // 누름은 스프링이 인라인 scale/translate로 그린다 (Web Animations가 아니다)
  const heldScale = async (reducedMotion) => {
    const m = await mount('icon-button', { reducedMotion })
    const b = await size(m.page, '#md button')
    await m.page.mouse.move(b.left + b.width / 2, b.top + b.height / 2)
    await m.page.mouse.down()
    await m.page.waitForTimeout(150)
    const scale = await m.page.evaluate(() => document.querySelector('#md button').style.scale)
    await m.page.mouse.up()
    await m.close()
    return scale
  }

  it('squeezes when pressed', async () => {
    assert.notEqual(await heldScale('no-preference'), '')
  })

  it('does not move under reduced motion when pressed', async () => {
    assert.equal(await heldScale('reduce'), '')
  })
})
