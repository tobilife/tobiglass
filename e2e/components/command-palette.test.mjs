import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const PANEL = '.palette'
const INPUT = '.palette [data-slot=command-input]'
const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const focusOn = (page, s) => page.waitForFunction((s) => document.activeElement?.matches(s) ?? false, s, { timeout: 5000 })
const opened = (page) =>
  page.waitForFunction((s) => {
    const el = document.querySelector(s)
    return !!el && el.checkVisibility() && !el.hasAttribute('data-ending-style')
  }, PANEL, { timeout: 5000 })
const closed = (page) => page.waitForFunction((s) => !document.querySelector(s), PANEL, { timeout: 5000 })
/** 강조된 명령의 글이 `text`가 되고, 검색칸의 aria-activedescendant가 그 명령을 가리킬 때까지 */
const highlighted = (page, text) =>
  page.waitForFunction(
    ([input, t]) => {
      const on = document.querySelector('.palette [role=option][aria-selected=true]')
      const field = document.querySelector(input)
      return !!on && on.textContent.trim() === t && on.hasAttribute('data-highlighted') && field.getAttribute('aria-activedescendant') === on.id && document.activeElement === field
    },
    [INPUT, text],
    { timeout: 5000 },
  )
/** 보이는 명령들의 글 */
const visible = (page) => page.evaluate(() => [...document.querySelectorAll('.palette [role=option]')].filter((el) => el.checkVisibility()).map((el) => el.textContent.trim()))
/** 열기: 단추를 누르고 검색칸에 초점이 올 때까지 */
const open = async (page) => {
  await page.click('.open')
  await opened(page)
  await focusOn(page, INPUT)
}

describe(`CommandPalette (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with the trigger named (${colorScheme})`, async () => {
      const m = await mount('command-palette', { colorScheme })
      await assertClean(assert, m)
      await m.page.waitForFunction(() => document.querySelector('.open')?.hasAttribute('data-tobiglass'), null, { timeout: 5000 })
      await m.close()
    })

  it('reads as a button that opens a dialog, and says its shortcut', async () => {
    const m = await mount('command-palette')
    assert.match(await m.page.locator('#root').ariaSnapshot(), /- button "Search commands"/)
    assert.equal(await m.page.getAttribute('.open', 'aria-haspopup'), 'dialog')
    assert.match(await m.page.getAttribute('.open', 'aria-keyshortcuts'), /^(Control|Meta)\+K$/)
    assert.match(await m.page.textContent('.open [data-slot=dialog-shortcut]'), /K/)
    await m.close()
  })

  it('opens with the shortcut from anywhere as a named modal of a search box over grouped commands', async () => {
    const m = await mount('command-palette')
    await m.page.click('#after')
    await m.page.keyboard.press('ControlOrMeta+k')
    await opened(m.page)
    await focusOn(m.page, INPUT)
    await m.page.waitForFunction(() => document.querySelector('.palette')?.hasAttribute('data-tobiglass'), null, { timeout: 5000 })
    const dialog = m.page.getByRole('dialog', { name: 'Command palette', exact: true })
    assert.equal(await dialog.getAttribute('aria-modal'), 'true')
    const tree = await dialog.ariaSnapshot()
    assert.match(tree, /- combobox "Search commands"/)
    assert.match(tree, /- listbox[^\n]*:[\s\S]*- group "Files":[\s\S]*- option "New file"[\s\S]*- option "Print" \[disabled\][\s\S]*- group "Settings":[\s\S]*- option "Change theme"/)
    await m.close()
  })

  it('opens from the button, with the first command highlighted and a visible ring on the search box', async () => {
    const m = await mount('command-palette')
    await tabTo(m.page, '.open')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('Enter')
    await opened(m.page)
    await focusOn(m.page, INPUT)
    assert.ok(await hasFocusRing(m.page))
    await highlighted(m.page, 'New file')
    await m.close()
  })

  it('moves the highlight with arrows, skipping disabled commands and wrapping, while focus stays in the search box', async () => {
    const m = await mount('command-palette')
    await open(m.page)
    await highlighted(m.page, 'New file')
    await m.page.keyboard.press('ArrowDown')
    await highlighted(m.page, 'Open file…')
    await m.page.keyboard.press('ArrowDown')
    await highlighted(m.page, 'Change theme')
    await m.page.keyboard.press('ArrowUp')
    await highlighted(m.page, 'Open file…')
    await m.page.keyboard.press('ArrowUp')
    await highlighted(m.page, 'New file')
    await m.page.keyboard.press('ArrowUp')
    await highlighted(m.page, 'Change language')
    await m.close()
  })

  it('filters as you type, by name and keyword, hides empty groups and shows the empty state', async () => {
    const m = await mount('command-palette')
    await open(m.page)
    await m.page.keyboard.type('theme')
    await m.page.waitForFunction(() => document.querySelectorAll('.palette [role=option]:not([hidden])').length === 1, null, { timeout: 5000 })
    assert.deepEqual(await visible(m.page), ['Change theme'])
    assert.equal(await m.page.evaluate(() => document.querySelector('.g-files').checkVisibility()), false, 'a group with no match hides')
    await highlighted(m.page, 'Change theme')
    await m.page.fill(INPUT, 'dark')
    await m.page.waitForFunction(() => document.querySelectorAll('.palette [role=option]:not([hidden])').length === 1, null, { timeout: 5000 })
    assert.deepEqual(await visible(m.page), ['Change theme'])
    await m.page.fill(INPUT, 'zzzz')
    const empty = m.page.locator('.palette [data-slot=command-empty]')
    await m.page.waitForFunction(() => document.querySelector('.palette [data-slot=command-empty]')?.textContent.trim() === 'No results.', null, { timeout: 5000 })
    assert.equal(await empty.getAttribute('role'), 'status')
    assert.ok(await empty.isVisible())
    assert.deepEqual(await visible(m.page), [])
    await m.page.fill(INPUT, '')
    await m.page.waitForFunction(() => document.querySelectorAll('.palette [role=option]:not([hidden])').length === 5, null, { timeout: 5000 })
    assert.equal(await m.page.evaluate(() => document.querySelector('.palette [data-slot=command-empty]').textContent.trim()), '')
    await m.close()
  })

  it('runs the highlighted command on Enter, closes, and gives focus back to the button', async () => {
    const m = await mount('command-palette')
    await open(m.page)
    await m.page.keyboard.type('lang')
    await highlighted(m.page, 'Change language')
    await m.page.keyboard.press('Enter')
    await m.page.waitForFunction(() => document.querySelector('#ran').textContent === 'language', null, { timeout: 5000 })
    await closed(m.page)
    await focusOn(m.page, '.open')
    await m.close()
  })

  it('runs a command on click', async () => {
    const m = await mount('command-palette')
    await open(m.page)
    await m.page.getByRole('option', { name: 'Open file…' }).click()
    await m.page.waitForFunction(() => document.querySelector('#ran').textContent === 'open-file', null, { timeout: 5000 })
    await closed(m.page)
    await m.close()
  })

  it('does not run a disabled command', async () => {
    const m = await mount('command-palette')
    await open(m.page)
    await m.page.getByRole('option', { name: 'Print' }).click({ force: true })
    await m.page.waitForTimeout(300)
    assert.equal(await m.page.textContent('#ran'), '')
    assert.ok(await m.page.evaluate(() => !!document.querySelector('.palette')), 'stays open')
    await m.close()
  })

  it('clears the search with the first Escape and closes with the second', async () => {
    const m = await mount('command-palette')
    await open(m.page)
    await m.page.keyboard.type('the')
    await m.page.waitForFunction((s) => document.querySelector(s).value === 'the', INPUT)
    await m.page.keyboard.press('Escape')
    await m.page.waitForFunction((s) => document.querySelector(s).value === '', INPUT, { timeout: 5000 })
    assert.ok(await m.page.evaluate(() => !!document.querySelector('.palette')), 'still open')
    await m.page.keyboard.press('Escape')
    await closed(m.page)
    await focusOn(m.page, '.open')
    assert.equal(await m.page.textContent('#ran'), '')
    await m.close()
  })

  it('keeps focus inside and the page behind inert and still while open', async () => {
    const m = await mount('command-palette')
    const locked = () => m.page.evaluate(() => [document.documentElement, document.body].some((el) => getComputedStyle(el).overflowY === 'hidden'))
    assert.equal(await locked(), false)
    await open(m.page)
    assert.equal(await locked(), true, 'page scroll is locked')
    for (let i = 0; i < 3; i++) {
      await m.page.keyboard.press('Tab')
      assert.ok(await m.page.evaluate(() => !!document.activeElement?.closest('.palette')), 'Tab stays in the dialog')
    }
    const reached = await m.page.evaluate(() => {
      const after = document.querySelector('#after')
      after.focus()
      return document.activeElement === after
    })
    assert.equal(reached, false, 'the page behind is inert')
    await m.page.keyboard.press('Escape')
    await closed(m.page)
    await m.page.waitForFunction(() => ![document.documentElement, document.body].some((el) => getComputedStyle(el).overflowY === 'hidden'), null, { timeout: 5000 })
    await m.close()
  })

  it('gives the button, the search box and every command a 44 point target', async () => {
    const m = await mount('command-palette')
    const button = await rect(m.page, '.open')
    assert.ok(button.height >= 44, JSON.stringify(button))
    await open(m.page)
    await m.page.waitForFunction(() => document.querySelector('.palette').getAnimations().every((a) => a.playState !== 'running'), null, { timeout: 5000 })
    await m.page.waitForTimeout(400)
    assert.ok((await rect(m.page, INPUT)).height >= 44)
    const heights = await m.page.evaluate(() => [...document.querySelectorAll('.palette [role=option]')].map((el) => el.getBoundingClientRect().height))
    assert.ok(heights.length === 5 && heights.every((h) => h >= 44), JSON.stringify(heights))
    await m.close()
  })

  it('runs right to left: the search icon and the keycap swap sides', async () => {
    for (const [dir, start] of [
      ['ltr', 'left'],
      ['rtl', 'right'],
    ]) {
      const m = await mount('command-palette', { dir })
      assert.equal(await sideOf(m.page, '.open > svg', '.open [data-slot=dialog-shortcut]'), start, `${dir}: trigger`)
      await open(m.page)
      assert.equal(await sideOf(m.page, '[data-tobi=command-palette-search] > svg', '[data-tobi=command-palette-search] [data-slot=command-input]'), start, `${dir}: search icon`)
      // 돋보기는 글자와 겹치지 않는다: 글은 돋보기 너머에서 시작한다
      const pad = await m.page.evaluate((s) => getComputedStyle(document.querySelector(s))[document.dir === 'rtl' ? 'paddingRight' : 'paddingLeft'], INPUT)
      assert.equal(pad, '44px', dir)
      await m.close()
    }
  })

  it('only fades the panel in under reduced motion', async () => {
    const property = async (reducedMotion) => {
      const m = await mount('command-palette', { reducedMotion })
      await open(m.page)
      const value = await m.page.evaluate(() => getComputedStyle(document.querySelector('.palette')).transitionProperty)
      await m.close()
      return value
    }
    assert.equal(await property('reduce'), 'opacity')
    assert.match(await property('no-preference'), /scale/)
  })

  if (ENGINE === 'chromium')
    it('marks the highlighted command with the system highlight in forced colours', async () => {
      const m = await mount('command-palette', { forcedColors: 'active' })
      await open(m.page)
      await highlighted(m.page, 'New file')
      const highlight = await m.page.evaluate(() => {
        const probe = document.createElement('span')
        probe.style.backgroundColor = 'Highlight'
        document.body.append(probe)
        return getComputedStyle(probe).backgroundColor
      })
      await m.page.waitForFunction((h) => getComputedStyle(document.querySelector('.palette [data-highlighted]')).backgroundColor === h, highlight, { timeout: 5000 })
      await m.close()
    })
})
