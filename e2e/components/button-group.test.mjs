import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)

describe(`ButtonGroup (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with the groups named (${colorScheme})`, async () => {
      const m = await mount('button-group', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a named group of buttons', async () => {
    const m = await mount('button-group')
    const tree = await m.page.locator('#root').ariaSnapshot()
    assert.match(tree, /- group "Text alignment":[\s\S]*- button "Left"[\s\S]*- button "Right"/)
    assert.match(tree, /- group "Zoom"/)
    await m.close()
  })

  it('joins its buttons edge to edge, in a row or a column', async () => {
    const m = await mount('button-group')
    const [a, b] = [await rect(m.page, '.b-left'), await rect(m.page, '.b-center')]
    assert.ok(Math.abs(a.right - b.left) <= 1 && Math.abs(a.top - b.top) <= 1, 'row joined')
    const [c, d] = [await rect(m.page, '.b-in'), await rect(m.page, '.b-out')]
    assert.ok(Math.abs(c.bottom - d.top) <= 1 && Math.abs(c.left - d.left) <= 1, 'column joined')
    await m.close()
  })

  it('draws no line before the first button when the WebGL canvas sits in front of it', async () => {
    const m = await mount('button-group')
    // Safari·Firefox의 WebGL 길은 유리 요소 맨 앞에 캔버스를 넣는다 (src/webgl/index.ts)
    const edge = await m.page.evaluate(() => {
      const c = document.createElement('canvas')
      c.setAttribute('data-tobiglass-canvas', '')
      c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
      document.querySelector('#row').prepend(c)
      return getComputedStyle(document.querySelector('.b-left')).borderInlineStartWidth
    })
    assert.equal(edge, '0px')
    assert.notEqual(await m.page.evaluate(() => getComputedStyle(document.querySelector('.b-center')).borderInlineStartWidth), '0px')
    await m.close()
  })

  it('turns the glass off on the buttons inside, so glass never sits on glass', async () => {
    const m = await mount('button-group')
    const mode = await m.page.evaluate(() => getComputedStyle(document.querySelector('.b-left')).getPropertyValue('--glass-mode').trim())
    assert.equal(mode, 'off')
    await m.close()
  })

  it('keeps every button in the tab order with a visible focus ring', async () => {
    const m = await mount('button-group')
    for (const id of ['.b-left', '.b-center', '.b-right']) {
      await tabTo(m.page, id, 2)
      assert.ok(await hasFocusRing(m.page), id)
    }
    await m.close()
  })

  it('follows the reading direction', async () => {
    for (const [dir, side] of [['ltr', 'left'], ['rtl', 'right']]) {
      const m = await mount('button-group', { dir })
      assert.equal(await sideOf(m.page, '.b-left', '.b-right'), side, dir)
      await m.close()
    }
  })
})
