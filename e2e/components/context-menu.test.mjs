import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

/** 초점 링이 집 강조색인가 (브라우저 기본 링이 아니라) */
const accentRing = (page) =>
  page.evaluate(() => {
    const probe = document.createElement('span')
    probe.style.color = 'var(--tobi-accent)'
    document.body.append(probe)
    const accent = getComputedStyle(probe).color
    probe.remove()
    return getComputedStyle(document.activeElement).outlineColor === accent
  })
const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const focusOn = (page, s) => page.waitForFunction((s) => document.activeElement?.matches(s) ?? false, s, { timeout: 5000 })
/** 초점 받은 메뉴 항목의 글이 `text`로 시작할 때까지 */
const focusItem = (page, text) => page.waitForFunction((t) => document.activeElement?.closest('[role^=menuitem]')?.textContent.trim().startsWith(t) ?? false, text, { timeout: 5000 })
const opened = (page, s) =>
  page.waitForFunction((s) => {
    const el = document.querySelector(s)
    return !!el && el.checkVisibility() && !el.hasAttribute('data-ending-style')
  }, s, { timeout: 5000 })
const closed = (page, s) =>
  page.waitForFunction((s) => {
    const el = document.querySelector(s)
    return !el || !el.checkVisibility()
  }, s, { timeout: 5000 })
/** 열고 닫힘의 전환이 끝날 때까지 (WebKit은 바뀐 전환을 놓칠 수 있어 조금 더 기다린다) */
const settled = async (page, s) => {
  await page.waitForFunction((s) => document.querySelector(s)?.getAnimations().every((a) => a.playState !== 'running') ?? false, s, { timeout: 5000 })
  await page.waitForTimeout(400)
}
/** 영역 안의 한 점 */
const pointIn = async (page, s, dx, dy) => {
  const r = await rect(page, s)
  return { x: Math.round(r.left + dx), y: Math.round(r.top + dy) }
}
/** 손가락으로 길게 누르기: 터치 포인터를 내리고 기다린다 (엔진마다 터치 흉내가 달라 포인터 이벤트를 직접 보낸다) */
const pressTouch = (page, s, { x, y }) =>
  page.evaluate(
    ([s, x, y]) => {
      const init = { bubbles: true, cancelable: true, composed: true, pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, buttons: 1, clientX: x, clientY: y }
      document.querySelector(s).dispatchEvent(new PointerEvent('pointerdown', init))
    },
    [s, x, y],
  )
const liftTouch = (page, s, { x, y }) =>
  page.evaluate(
    ([s, x, y]) => {
      const init = { bubbles: true, cancelable: true, composed: true, pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, buttons: 0, clientX: x, clientY: y }
      document.querySelector(s).dispatchEvent(new PointerEvent('pointerup', init))
    },
    [s, x, y],
  )

describe(`ContextMenu (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly (${colorScheme})`, async () => {
      const m = await mount('context-menu', { colorScheme })
      await assertClean(assert, m)
      assert.equal(await m.page.locator('[role=menu]').count(), 0)
      await m.close()
    })

  it('opens a glass menu at the pointer on a right-click, instead of the browser menu', async () => {
    const m = await mount('context-menu')
    const at = await pointIn(m.page, '#area', 70, 50)
    await m.page.mouse.click(at.x, at.y, { button: 'right' })
    await opened(m.page, '.menu')
    await m.page.waitForFunction(() => document.querySelector('.menu')?.hasAttribute('data-tobiglass'), null, { timeout: 5000 })
    assert.ok(await m.page.evaluate(() => document.querySelector('#area').hasAttribute('data-open')))
    assert.match(
      await m.page.getByRole('menu').ariaSnapshot(),
      /- menuitem "Copy[\s\S]*- menuitem "Duplicate"[\s\S]*- separator[\s\S]*- menuitemcheckbox "Show grid" \[checked\][\s\S]*- menuitem "Share[\s\S]*- menuitem "Delete"/,
    )
    await settled(m.page, '.menu')
    const menu = await rect(m.page, '.menu')
    assert.ok(Math.abs(menu.left - at.x) <= 12 && Math.abs(menu.top - at.y) <= 12, `menu at ${menu.left},${menu.top}, pointer at ${at.x},${at.y}`)
    assert.ok(await m.page.evaluate(() => !!document.activeElement?.closest('[role=menu]')), 'focus moves into the menu')
    await m.page.keyboard.press('Escape')
    await closed(m.page, '.menu')
    await m.close()
  })

  it('cancels the browser menu only where it opens its own', async () => {
    const m = await mount('context-menu')
    const fire = (s) =>
      m.page.evaluate((s) => {
        const r = document.querySelector(s).getBoundingClientRect()
        return document.querySelector(s).dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: r.left + 20, clientY: r.top + 20 }))
      }, s)
    assert.equal(await fire('#plain'), true, 'a disabled area leaves the browser its menu')
    await m.page.waitForTimeout(200)
    assert.equal(await m.page.locator('.plain-menu').count(), 0)
    assert.equal(await fire('#area'), false, 'the area cancels the browser menu')
    await opened(m.page, '.menu')
    await m.close()
  })

  it('opens from the keyboard with Shift+F10 on the first item, and gives focus back on Escape', async () => {
    const m = await mount('context-menu')
    await tabTo(m.page, '#area')
    assert.ok(await hasFocusRing(m.page))
    assert.ok(await accentRing(m.page), 'the ring is the accent colour')
    await m.page.keyboard.press('Shift+F10')
    await opened(m.page, '.menu')
    await focusItem(m.page, 'Copy')
    await m.page.keyboard.press('ArrowDown')
    await focusItem(m.page, 'Duplicate')
    await m.page.keyboard.press('End')
    await focusItem(m.page, 'Delete')
    await m.page.keyboard.press('Home')
    await focusItem(m.page, 'Copy')
    await m.page.keyboard.press('s')
    await focusItem(m.page, 'Show grid')
    await m.page.keyboard.press('Escape')
    await closed(m.page, '.menu')
    await focusOn(m.page, '#area')
    await m.close()
  })

  it('runs an item with Enter and closes; a check item toggles and stays open', async () => {
    const m = await mount('context-menu')
    await tabTo(m.page, '#area')
    await m.page.keyboard.press('Shift+F10')
    await focusItem(m.page, 'Copy')
    await m.page.keyboard.press('ArrowDown')
    await m.page.keyboard.press('ArrowDown')
    await focusItem(m.page, 'Show grid')
    await m.page.keyboard.press('Space')
    await m.page.waitForFunction(() => document.activeElement?.getAttribute('aria-checked') === 'false', null, { timeout: 5000 })
    assert.ok(await m.page.evaluate(() => document.querySelector('.menu').checkVisibility()), 'stays open')
    await m.page.keyboard.press('ArrowUp')
    await focusItem(m.page, 'Duplicate')
    await m.page.keyboard.press('Enter')
    await m.page.waitForFunction(() => document.querySelector('#picked').textContent === 'duplicate', null, { timeout: 5000 })
    await closed(m.page, '.menu')
    await focusOn(m.page, '#area')
    await m.close()
  })

  it('runs an item by pointer', async () => {
    const m = await mount('context-menu')
    const at = await pointIn(m.page, '#area', 40, 40)
    await m.page.mouse.click(at.x, at.y, { button: 'right' })
    await opened(m.page, '.menu')
    await settled(m.page, '.menu')
    await m.page.getByRole('menuitem', { name: 'Delete' }).click()
    await m.page.waitForFunction(() => document.querySelector('#picked').textContent === 'delete', null, { timeout: 5000 })
    await closed(m.page, '.menu')
    await m.close()
  })

  it('opens at the finger on a long press', async () => {
    const m = await mount('context-menu')
    const at = await pointIn(m.page, '#area', 90, 60)
    await pressTouch(m.page, '#area', at)
    await m.page.waitForTimeout(200)
    assert.equal(await m.page.locator('.menu').count(), 0, 'a short press opens nothing')
    await opened(m.page, '.menu')
    await liftTouch(m.page, '#area', at)
    await settled(m.page, '.menu')
    const menu = await rect(m.page, '.menu')
    assert.ok(Math.abs(menu.left - at.x) <= 12 && Math.abs(menu.top - at.y) <= 12, `menu at ${menu.left},${menu.top}, finger at ${at.x},${at.y}`)
    assert.ok(await m.page.evaluate(() => document.querySelector('.menu').checkVisibility()), 'lifting the finger keeps it open')
    await m.close()
  })

  it('gives every item a 44 point target', async () => {
    const m = await mount('context-menu')
    const at = await pointIn(m.page, '#area', 40, 40)
    await m.page.mouse.click(at.x, at.y, { button: 'right' })
    await opened(m.page, '.menu')
    await settled(m.page, '.menu')
    const heights = await m.page.evaluate(() => [...document.querySelectorAll('.menu [role^=menuitem]')].map((el) => el.getBoundingClientRect().height))
    assert.ok(heights.length === 5 && heights.every((h) => h >= 44), JSON.stringify(heights))
    await m.close()
  })

  it('runs right to left: the menu grows from the pointer to the left and submenus open with ArrowLeft', async () => {
    for (const [dir, forward, back] of [
      ['ltr', 'ArrowRight', 'ArrowLeft'],
      ['rtl', 'ArrowLeft', 'ArrowRight'],
    ]) {
      const m = await mount('context-menu', { dir })
      const r = await rect(m.page, '#area')
      const at = { x: Math.round(dir === 'rtl' ? r.right - 40 : r.left + 40), y: Math.round(r.top + 40) }
      await m.page.mouse.click(at.x, at.y, { button: 'right' })
      await opened(m.page, '.menu')
      await settled(m.page, '.menu')
      const menu = await rect(m.page, '.menu')
      const edge = dir === 'rtl' ? menu.right : menu.left
      assert.ok(Math.abs(edge - at.x) <= 12, `${dir}: menu edge ${edge}, pointer ${at.x}`)
      await m.page.keyboard.press('End')
      await focusItem(m.page, 'Delete')
      await m.page.keyboard.press('ArrowUp')
      await focusItem(m.page, 'Share')
      await m.page.keyboard.press(forward)
      await focusItem(m.page, 'Email link')
      const [parent, child] = [await rect(m.page, '.i-share'), await rect(m.page, '.sub')]
      assert.equal(child.left + child.width / 2 < parent.left + parent.width / 2 ? 'left' : 'right', dir === 'rtl' ? 'left' : 'right', `${dir}: submenu side`)
      await m.page.keyboard.press(back)
      await focusItem(m.page, 'Share')
      await m.close()
    }
  })

  it('only fades the menu in under reduced motion', async () => {
    const property = async (reducedMotion) => {
      const m = await mount('context-menu', { reducedMotion })
      const at = await pointIn(m.page, '#area', 40, 40)
      await m.page.mouse.click(at.x, at.y, { button: 'right' })
      await opened(m.page, '.menu')
      const value = await m.page.evaluate(() => getComputedStyle(document.querySelector('.menu')).transitionProperty)
      await m.close()
      return value
    }
    assert.equal(await property('reduce'), 'opacity')
    assert.match(await property('no-preference'), /scale/)
  })

  if (ENGINE === 'chromium')
    it('marks the focused item with the system highlight in forced colours', async () => {
      const m = await mount('context-menu', { forcedColors: 'active' })
      await tabTo(m.page, '#area')
      await m.page.keyboard.press('Shift+F10')
      await opened(m.page, '.menu')
      await focusItem(m.page, 'Copy')
      const highlight = await m.page.evaluate(() => {
        const probe = document.createElement('span')
        probe.style.backgroundColor = 'Highlight'
        document.body.append(probe)
        return getComputedStyle(probe).backgroundColor
      })
      await m.page.waitForFunction((h) => getComputedStyle(document.activeElement).backgroundColor === h, highlight, { timeout: 5000 })
      await m.close()
    })
})
