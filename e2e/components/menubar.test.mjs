import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'
import { clockProbe } from '../lib/clock.mjs'

after(shutdown)

const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const focusOn = (page, s) => page.waitForFunction((s) => document.activeElement?.matches(s) ?? false, s, { timeout: 5000 })
/** 초점 받은 메뉴 항목의 글이 `text`로 시작할 때까지 */
const focusItem = (page, text) => page.waitForFunction((t) => document.activeElement?.closest('[role^=menuitem]')?.textContent.trim().startsWith(t) ?? false, text, { timeout: 5000 })
/** 메뉴 판이 보이는가 (닫히는 중은 뺀다) */
const isOpen = (page, s) => page.evaluate((s) => {
  const el = document.querySelector(s)
  return !!el && el.checkVisibility() && !el.hasAttribute('data-ending-style')
}, s)
const opened = (page, s) => page.waitForFunction((s) => {
  const el = document.querySelector(s)
  // 열리는 동안 판은 .88배로 작다: 줄어든 모습을 재지 않도록 움직임이 끝날 때까지 기다린다
  return !!el && el.checkVisibility() && !el.hasAttribute('data-ending-style') && document.getAnimations().every((a) => a.playState !== 'running')
}, s, { timeout: 5000 }).catch(async (error) => {
  // 다 열리지 않으면 문서 시계가 흐르는지 남긴다
  throw new Error(`${s} never settled: ${JSON.stringify(await clockProbe(page))}`, { cause: error })
})
const closed = (page, s) => page.waitForFunction((s) => {
  const el = document.querySelector(s)
  return !el || !el.checkVisibility()
}, s, { timeout: 5000 })

describe(`Menubar (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every menu named (${colorScheme})`, async () => {
      const m = await mount('menubar', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a named menubar of menu items that open menus', async () => {
    const m = await mount('menubar')
    const tree = await m.page.locator('#bar').ariaSnapshot()
    assert.match(tree, /- menubar "Application":[\s\S]*- menuitem "File"[\s\S]*- menuitem "Edit"[\s\S]*- menuitem "View"/)
    assert.equal(await m.page.getAttribute('.m-file', 'aria-haspopup'), 'menu')
    await m.close()
  })

  it('draws the bar and its menus in glass', async () => {
    const m = await mount('menubar')
    await m.page.waitForFunction(() => document.querySelector('#bar')?.hasAttribute('data-tobiglass'))
    await m.page.click('.m-file')
    await opened(m.page, '.c-file')
    await m.page.waitForFunction(() => document.querySelector('.c-file')?.hasAttribute('data-tobiglass'))
    assert.match(await m.page.getByRole('menu').ariaSnapshot(), /- menuitem "New file/)
    await m.close()
  })

  it('takes one tab stop and moves between menus with arrows, Home and End', async () => {
    const m = await mount('menubar')
    await tabTo(m.page, '.m-file')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('ArrowRight')
    await focusOn(m.page, '.m-edit')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('ArrowRight')
    await focusOn(m.page, '.m-view')
    await m.page.keyboard.press('ArrowRight')
    await focusOn(m.page, '.m-file')
    await m.page.keyboard.press('End')
    await focusOn(m.page, '.m-view')
    await m.page.keyboard.press('Home')
    await focusOn(m.page, '.m-file')
    assert.equal(await isOpen(m.page, '.c-file'), false, 'moving does not open menus')
    await m.page.keyboard.press('Tab')
    await focusOn(m.page, '#after')
    await m.page.keyboard.press('Shift+Tab')
    await focusOn(m.page, '.m-file')
    await m.close()
  })

  it('opens a menu with ArrowDown, moves to the next menu with ArrowRight, and closes with Escape', async () => {
    const m = await mount('menubar')
    await tabTo(m.page, '.m-file')
    await m.page.keyboard.press('ArrowDown')
    await opened(m.page, '.c-file')
    await focusItem(m.page, 'New file')
    assert.equal(await m.page.getAttribute('.m-file', 'aria-expanded'), 'true')
    await m.page.keyboard.press('ArrowDown')
    await focusItem(m.page, 'Open…')
    // 하위 메뉴가 없는 항목에서 오른쪽: 이웃 메뉴가 첫 항목에서 열린다
    await m.page.keyboard.press('ArrowRight')
    await opened(m.page, '.c-edit')
    await focusItem(m.page, 'Undo')
    await closed(m.page, '.c-file')
    await m.page.keyboard.press('ArrowLeft')
    await opened(m.page, '.c-file')
    await focusItem(m.page, 'New file')
    await m.page.keyboard.press('Escape')
    await closed(m.page, '.c-file')
    await focusOn(m.page, '.m-file')
    assert.equal(await m.page.getAttribute('.m-file', 'aria-expanded'), 'false')
    await m.close()
  })

  it('runs an item with Enter, closes, and gives focus back to its menu', async () => {
    const m = await mount('menubar')
    await tabTo(m.page, '.m-file')
    await m.page.keyboard.press('ArrowRight')
    await focusOn(m.page, '.m-edit')
    await m.page.keyboard.press('Enter')
    await opened(m.page, '.c-edit')
    await focusItem(m.page, 'Undo')
    await m.page.keyboard.press('ArrowDown')
    await focusItem(m.page, 'Redo')
    await m.page.keyboard.press('Enter')
    await m.page.waitForFunction(() => document.querySelector('#picked').textContent === 'redo')
    await closed(m.page, '.c-edit')
    await focusOn(m.page, '.m-edit')
    await m.close()
  })

  it('opens a submenu with ArrowRight and leaves it with ArrowLeft', async () => {
    const m = await mount('menubar')
    await tabTo(m.page, '.m-file')
    await m.page.keyboard.press('ArrowDown')
    await focusItem(m.page, 'New file')
    await m.page.keyboard.press('ArrowDown')
    await m.page.keyboard.press('ArrowDown')
    await focusItem(m.page, 'Open recent')
    await m.page.keyboard.press('ArrowRight')
    await focusItem(m.page, 'notes.md')
    await m.page.keyboard.press('ArrowLeft')
    await focusItem(m.page, 'Open recent')
    assert.ok(await isOpen(m.page, '.c-file'), 'the parent menu stays open')
    await m.close()
  })

  it('keeps the menu open when a check item is toggled', async () => {
    const m = await mount('menubar')
    await tabTo(m.page, '.m-file')
    await m.page.keyboard.press('End')
    await focusOn(m.page, '.m-view')
    await m.page.keyboard.press('ArrowDown')
    await focusItem(m.page, 'Show toolbar')
    const check = m.page.getByRole('menuitemcheckbox', { name: 'Show toolbar' })
    assert.equal(await check.getAttribute('aria-checked'), 'true')
    await m.page.keyboard.press('Space')
    await m.page.waitForFunction(() => document.activeElement?.getAttribute('aria-checked') === 'false')
    assert.ok(await isOpen(m.page, '.c-view'))
    assert.equal(await m.page.getByRole('menuitemradio', { name: 'Fit' }).getAttribute('aria-checked'), 'true')
    await m.close()
  })

  it('jumps to a menu by its first letter', async () => {
    const m = await mount('menubar')
    await tabTo(m.page, '.m-file')
    await m.page.keyboard.press('v')
    await focusOn(m.page, '.m-view')
    await m.page.waitForTimeout(1100)
    await m.page.keyboard.press('e')
    await focusOn(m.page, '.m-edit')
    await m.close()
  })

  it('opens by pointer and switches menus while one is open, like a desktop menubar', async () => {
    const m = await mount('menubar')
    await m.page.click('.m-file')
    await opened(m.page, '.c-file')
    const edit = await rect(m.page, '.m-edit')
    await m.page.mouse.move(edit.left + edit.width / 2, edit.top + edit.height / 2, { steps: 4 })
    await opened(m.page, '.c-edit')
    await closed(m.page, '.c-file')
    await m.page.mouse.click(600, 680)
    await closed(m.page, '.c-edit')
    await m.close()
  })

  it('gives menus and their items a 44 point target', async () => {
    const m = await mount('menubar')
    for (const s of ['.m-file', '.m-edit', '.m-view']) {
      const r = await rect(m.page, s)
      assert.ok(r.width >= 44 && r.height >= 44, `${s} ${JSON.stringify(r)}`)
    }
    await m.page.click('.m-file')
    await opened(m.page, '.c-file')
    const heights = await m.page.evaluate(() => [...document.querySelectorAll('.c-file [role=menuitem]')].map((el) => el.getBoundingClientRect().height))
    assert.ok(heights.length >= 3 && heights.every((h) => h >= 44), JSON.stringify(heights))
    await m.close()
  })

  it('runs right to left: File on the right, ArrowLeft moving on, submenus opening with ArrowLeft to the left', async () => {
    for (const [dir, side, forward] of [
      ['ltr', 'left', 'ArrowRight'],
      ['rtl', 'right', 'ArrowLeft'],
    ]) {
      const m = await mount('menubar', { dir })
      assert.equal(await sideOf(m.page, '.m-file', '.m-edit'), side, dir)
      await tabTo(m.page, '.m-file')
      await m.page.keyboard.press(forward)
      await focusOn(m.page, '.m-edit')
      await m.page.keyboard.press('Home')
      await focusOn(m.page, '.m-file')
      await m.page.keyboard.press('ArrowDown')
      await focusItem(m.page, 'New file')
      await m.page.keyboard.press('ArrowDown')
      await m.page.keyboard.press('ArrowDown')
      await focusItem(m.page, 'Open recent')
      // 하위 메뉴는 글이 나아가는 쪽에 열린다
      const sub = await m.page.evaluate(() => getComputedStyle(document.querySelector('.i-recent'), '::after').content)
      assert.match(sub, /^"›"/, 'the submenu mark is the mirrored glyph, which the bidi algorithm turns in RTL')
      await m.page.keyboard.press(forward)
      await focusItem(m.page, 'notes.md')
      const [parent, child] = [await rect(m.page, '.i-recent'), await m.page.evaluate(() => document.activeElement.closest('[role=menu]').getBoundingClientRect().toJSON())]
      assert.equal(child.left + child.width / 2 < parent.left + parent.width / 2 ? 'left' : 'right', dir === 'rtl' ? 'left' : 'right', `${dir}: submenu side`)
      await m.close()
    }
  })

  it('only fades a menu in under reduced motion', async () => {
    const property = async (reducedMotion) => {
      const m = await mount('menubar', { reducedMotion })
      await m.page.click('.m-file')
      await opened(m.page, '.c-file')
      const value = await m.page.evaluate(() => getComputedStyle(document.querySelector('.c-file')).transitionProperty)
      await m.close()
      return value
    }
    assert.equal(await property('reduce'), 'opacity')
    assert.match(await property('no-preference'), /scale/)
  })

  if (ENGINE === 'chromium')
    it('marks the open menu with the system highlight in forced colours', async () => {
      const m = await mount('menubar', { forcedColors: 'active' })
      await tabTo(m.page, '.m-file')
      await m.page.keyboard.press('ArrowDown')
      await opened(m.page, '.c-file')
      const [highlight, border] = await m.page.evaluate(() => {
        const probe = document.createElement('span')
        probe.style.backgroundColor = 'Highlight'
        document.body.append(probe)
        return [getComputedStyle(probe).backgroundColor, getComputedStyle(document.querySelector('.c-file')).borderTopStyle]
      })
      // 막대 단추의 바탕은 전환으로 바뀐다: 끝난 값을 기다린다
      await m.page.waitForFunction((h) => getComputedStyle(document.querySelector('.m-file')).backgroundColor === h, highlight, { timeout: 5000 })
      assert.equal(border, 'solid')
      await m.close()
    })
})
