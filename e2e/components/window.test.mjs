import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const text = (page, s) => page.textContent(s)
/** 위치 출력이 `xy`가 될 때까지 기다린다 */
const at = (page, xy) => page.waitForFunction((xy) => document.querySelector('#at').textContent === xy, xy, { timeout: 5000 })

describe(`Window (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every control named (${colorScheme})`, async () => {
      const m = await mount('window', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a region named by its title, with its window buttons', async () => {
    const m = await mount('window')
    const tree = await m.page.locator('#notes').ariaSnapshot()
    assert.match(tree, /- region "Notes"/)
    assert.match(tree, /- group "Window"/)
    for (const name of ['Close', 'Minimize', 'Zoom']) assert.match(tree, new RegExp(`- button "${name}"`))
    assert.match(tree, /- heading "Notes" \[level=2\]/)
    assert.match(await m.page.locator('#still').ariaSnapshot(), /- heading "About this desk" \[level=3\]/)
    assert.equal(await m.page.locator('#still [data-tobi=window-controls]').count(), 0)
    await m.close()
  })

  it('draws a glass pane', async () => {
    const m = await mount('window')
    await m.page.waitForFunction(() => document.querySelector('#notes')?.hasAttribute('data-tobiglass'))
    await m.close()
  })

  it('runs each window button, by pointer and keyboard', async () => {
    const m = await mount('window')
    await m.page.click('#notes [data-control=zoom]')
    assert.equal(await text(m.page, '#log'), 'zoom')
    // 누른 단추 뒤에서 Tab 을 시작하면 Firefox 는 문서 끝에서 돌아오지 않는다: 제목 막대에서 시작한다
    await m.page.focus('#notes [data-tobi=window-bar]')
    await tabTo(m.page, '#notes [data-control=close]')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('Enter')
    await m.page.waitForFunction(() => document.querySelector('#log').textContent === 'close')
    await m.page.keyboard.press('Tab')
    await m.page.keyboard.press('Space')
    await m.page.waitForFunction(() => document.querySelector('#log').textContent === 'minimize')
    await m.close()
  })

  it('moves from the title bar with the arrow keys, further with Shift', async () => {
    const m = await mount('window')
    await tabTo(m.page, '#notes [data-tobi=window-bar]')
    assert.ok(await hasFocusRing(m.page))
    const tree = await m.page.locator('#notes').ariaSnapshot()
    assert.match(tree, /- group "Move window"/)
    const description = await m.page.evaluate(() => document.getElementById(document.activeElement.getAttribute('aria-describedby'))?.textContent)
    assert.match(description, /Arrow keys move the window/)
    const before = await rect(m.page, '#notes')
    await m.page.keyboard.press('ArrowRight')
    await at(m.page, '30,20')
    await m.page.keyboard.press('Shift+ArrowDown')
    await at(m.page, '30,70')
    const after = await rect(m.page, '#notes')
    assert.equal(Math.round(after.left - before.left), 10)
    assert.equal(Math.round(after.top - before.top), 50)
    await m.close()
  })

  it('stays inside its desk', async () => {
    const m = await mount('window')
    await tabTo(m.page, '#notes [data-tobi=window-bar]')
    for (let i = 0; i < 8; i++) await m.page.keyboard.press('Shift+ArrowLeft')
    for (let i = 0; i < 12; i++) await m.page.keyboard.press('Shift+ArrowDown')
    await m.page.waitForTimeout(100)
    const [win, desk] = [await rect(m.page, '#notes'), await rect(m.page, '#desk')]
    assert.ok(win.left >= desk.left, `left ${win.left} ${desk.left}`)
    assert.ok(win.bottom <= desk.bottom + 0.5, `bottom ${win.bottom} ${desk.bottom}`)
    assert.ok(desk.left + 2 > win.left, 'pushed against the left edge')
    await m.close()
  })

  it('follows a drag on the title bar, but not one that starts on a button in it', async () => {
    const m = await mount('window')
    const title = await rect(m.page, '#notes [data-tobi=window-title]')
    const x = title.left + title.width / 2
    const y = title.top + title.height / 2
    await m.page.mouse.move(x, y)
    await m.page.mouse.down()
    await m.page.mouse.move(x + 40, y + 30, { steps: 6 })
    await m.page.mouse.up()
    await at(m.page, '60,50')
    const share = await rect(m.page, '.w-share')
    await m.page.mouse.move(share.left + 8, share.top + 8)
    await m.page.mouse.down()
    await m.page.mouse.move(share.left + 80, share.top + 60, { steps: 6 })
    await m.page.mouse.up()
    await m.page.waitForTimeout(100)
    assert.equal(await text(m.page, '#at'), '60,50')
    await m.close()
  })

  it('gives each window button a 24 point target', async () => {
    const m = await mount('window')
    for (const kind of ['close', 'minimize', 'zoom']) {
      const r = await rect(m.page, `#notes [data-control=${kind}]`)
      assert.ok(r.width >= 24 && r.height >= 24, `${kind} ${JSON.stringify(r)}`)
    }
    assert.ok((await rect(m.page, '#notes [data-tobi=window-bar]')).height >= 44)
    await m.close()
  })

  it('puts the window buttons at the start of the bar, right to left too', async () => {
    for (const [dir, side] of [
      ['ltr', 'left'],
      ['rtl', 'right'],
    ]) {
      const m = await mount('window', { dir })
      assert.equal(await sideOf(m.page, '#notes [data-control=close]', '#notes [data-tobi=window-title]'), side, dir)
      await m.close()
    }
  })

  if (ENGINE === 'chromium')
    it('outlines the window and shows the button symbols in forced colours', async () => {
      const m = await mount('window', { forcedColors: 'active' })
      const [border, glyph] = await m.page.evaluate(() => [
        getComputedStyle(document.querySelector('#notes')).borderTopStyle,
        getComputedStyle(document.querySelector('#notes [data-control=close] svg')).opacity,
      ])
      assert.equal(border, 'solid')
      assert.equal(glyph, '1')
      await m.close()
    })
})
