import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const URL_ = 'https://example.com/post/42'
const CONTENT = '[data-slot=dialog-content][data-tobi=share-sheet]'
const MESSAGES = `${CONTENT} button[data-tobi=share-sheet-target]:not([data-action])`
const COPY = `${CONTENT} [data-action=copy]`
const CLOSE = `${CONTENT} [data-tobi=share-sheet-close]`
const focusOn = (page, s) => page.waitForFunction((s) => document.activeElement?.matches(s) ?? false, s, { timeout: 5000 })
async function opened(page) {
  const dialog = page.getByRole('dialog', { name: 'Share', exact: true })
  await dialog.waitFor()
  await page.waitForFunction((s) => {
    const el = document.querySelector(s)
    return !!el && !el.hasAttribute('data-starting-style')
  }, CONTENT, { timeout: 5000 })
  return dialog
}
const gone = (page) => page.waitForFunction((s) => !document.querySelector(s), CONTENT, { timeout: 5000 })
const sheets = (page) => page.locator(CONTENT).count()

// 브라우저마다 공유 시트가 있기도 없기도 하다: 시험마다 정해 준다
const noShare = (page) => page.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }))
/** 공유 시트를 흉내 낸다. `failure`가 있으면 그 이름의 오류로 끝난다 (AbortError는 사용자가 취소한 것). */
const fakeShare = (page, failure) =>
  page.evaluate((failure) => {
    window.shared = null
    Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true })
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (data) => {
        window.shared = JSON.parse(JSON.stringify(data))
        if (failure) throw new DOMException('Share failed', failure)
      },
    })
  }, failure)
const fakeClipboard = (page) =>
  page.evaluate(() => {
    window.clipboardText = null
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text) => void (window.clipboardText = text) } })
  })

describe(`ShareSheet (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with its trigger named (${colorScheme})`, async () => {
      const m = await mount('share-sheet', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('is a named button that says it opens a dialog', async () => {
    const m = await mount('share-sheet')
    assert.match(await m.page.locator('#root').ariaSnapshot(), /- button "Share"/)
    assert.equal(await m.page.getAttribute('#share', 'aria-haspopup'), 'dialog')
    // 모달 Dialog 트리거에는 UI SDK가 aria-expanded를 넣지 않는다
    assert.equal(await m.page.getAttribute('#share', 'aria-expanded'), null)
    await m.close()
  })

  it('hands the link to the system share sheet when the browser has one, and opens nothing of its own', async () => {
    const m = await mount('share-sheet')
    await fakeShare(m.page)
    await m.page.click('#share')
    await m.page.waitForFunction(() => window.shared !== null, null, { timeout: 5000 })
    assert.deepEqual(await m.page.evaluate(() => window.shared), { url: URL_, title: 'Glass in the browser' })
    await m.page.waitForTimeout(300)
    assert.equal(await sheets(m.page), 0)
    await m.close()
  })

  it('leaves it closed when the user cancels the system sheet, and falls back to the glass sheet when it fails', async () => {
    const m = await mount('share-sheet')
    await fakeShare(m.page, 'AbortError')
    await m.page.click('#share')
    await m.page.waitForFunction(() => window.shared !== null, null, { timeout: 5000 })
    await m.page.waitForTimeout(300)
    assert.equal(await sheets(m.page), 0, 'cancel opens nothing')
    await fakeShare(m.page, 'NotAllowedError')
    await m.page.click('#share')
    await opened(m.page)
    assert.equal(await sheets(m.page), 1)
    await m.close()
  })

  it('opens the glass sheet as a labelled modal of targets when the browser has no share sheet', async () => {
    const m = await mount('share-sheet')
    await noShare(m.page)
    await m.page.click('#share')
    const dialog = await opened(m.page)
    const tree = await dialog.ariaSnapshot()
    assert.match(tree, /- heading "Share"/)
    assert.match(tree, /Glass in the browser/)
    assert.match(tree, /- list:[\s\S]*- link "Email"[\s\S]*- button "Messages"[\s\S]*- button "Copy link"/)
    assert.match(tree, /- button "Close"/)
    const email = dialog.getByRole('link', { name: 'Email', exact: true })
    assert.equal(await email.getAttribute('href'), `mailto:?subject=Glass%20in%20the%20browser&body=${encodeURIComponent(URL_)}`)
    assert.equal(await email.getAttribute('target'), '_blank')
    assert.equal(await dialog.evaluate((el) => el.contains(document.activeElement)), true, 'focus moves in')
    assert.equal(await m.page.evaluate(() => !!document.querySelector('#share').closest('[inert]')), true, 'the page behind is inert')
    await m.close()
  })

  it('always shows its own sheet with native={false}', async () => {
    const m = await mount('share-sheet')
    await fakeShare(m.page)
    await m.page.click('#sheet-only')
    const dialog = await opened(m.page)
    assert.match(await dialog.ariaSnapshot(), /example\.com\/only-sheet/)
    assert.equal(await m.page.evaluate(() => window.shared), null)
    await m.close()
  })

  it('works from the keyboard: a visible ring on each target, and a target closes the sheet and returns focus', async () => {
    const m = await mount('share-sheet')
    await noShare(m.page)
    await tabTo(m.page, '#share')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('Enter')
    await opened(m.page)
    await tabTo(m.page, MESSAGES)
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('Enter')
    await gone(m.page)
    assert.equal(await m.page.textContent('#picked'), URL_)
    await focusOn(m.page, '#share')
    await m.close()
  })

  it('copies the link, says so, and stays open', async () => {
    const m = await mount('share-sheet')
    await noShare(m.page)
    await fakeClipboard(m.page)
    await m.page.click('#share')
    await opened(m.page)
    await tabTo(m.page, COPY)
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('Enter')
    await m.page.waitForFunction(() => window.clipboardText !== null, null, { timeout: 5000 })
    assert.equal(await m.page.evaluate(() => window.clipboardText), URL_)
    await m.page.waitForFunction((s) => document.querySelector(s)?.textContent === 'Link copied', COPY, { timeout: 5000 })
    assert.equal(await m.page.textContent(`${CONTENT} [role=status]`), 'Link copied')
    assert.equal(await m.page.textContent('#copied'), URL_)
    assert.equal(await sheets(m.page), 1)
    await m.close()
  })

  it('closes with Escape and with the close button, returning focus to the trigger', async () => {
    const m = await mount('share-sheet')
    await noShare(m.page)
    await m.page.click('#share')
    await opened(m.page)
    await m.page.keyboard.press('Escape')
    await gone(m.page)
    await focusOn(m.page, '#share')
    assert.equal(await m.page.evaluate(() => !!document.querySelector('#share').closest('[inert]')), false)
    await m.page.click('#share')
    await opened(m.page)
    await m.page.click(CLOSE)
    await gone(m.page)
    await m.close()
  })

  it('gives every target and the close button a 44 point target', async () => {
    const m = await mount('share-sheet')
    await noShare(m.page)
    await m.page.click('#share')
    await opened(m.page)
    for (const s of [`${CONTENT} a[data-tobi=share-sheet-target]`, MESSAGES, COPY]) {
      const b = await m.page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
      assert.ok(b.width >= 44 && b.height >= 44, `${s} ${JSON.stringify(b)}`)
    }
    // 닫기 단추는 32px로 그려도 가장자리 바깥 4px까지 받는다
    const hit = await m.page.evaluate((s) => {
      const r = document.querySelector(s).getBoundingClientRect()
      return document.elementFromPoint(r.left + r.width / 2, r.bottom + 4)?.closest(s) != null
    }, CLOSE)
    assert.ok(hit)
    await m.close()
  })

  it('lays the targets out in reading order right to left', async () => {
    for (const dir of ['ltr', 'rtl']) {
      const m = await mount('share-sheet', { dir })
      await noShare(m.page)
      await m.page.click('#share')
      await opened(m.page)
      assert.equal(await sideOf(m.page, `${CONTENT} a[data-tobi=share-sheet-target]`, MESSAGES), dir === 'rtl' ? 'right' : 'left', dir)
      assert.equal(await sideOf(m.page, CLOSE, `${CONTENT} [data-slot=dialog-description]`), dir === 'rtl' ? 'left' : 'right', `${dir}: close button at the end`)
      await m.close()
    }
  })

  it('draws the panel in glass', async () => {
    const m = await mount('share-sheet')
    await noShare(m.page)
    await m.page.click('#share')
    await opened(m.page)
    await m.page.waitForFunction((s) => document.querySelector(s)?.hasAttribute('data-tobiglass'), CONTENT, { timeout: 5000 })
    await m.close()
  })

  it('only fades in under reduced motion', async () => {
    const property = async (reducedMotion) => {
      const m = await mount('share-sheet', { reducedMotion })
      await noShare(m.page)
      await m.page.click('#share')
      await opened(m.page)
      const value = await m.page.evaluate((s) => getComputedStyle(document.querySelector(s)).transitionProperty, CONTENT)
      await m.close()
      return value
    }
    assert.equal(await property('reduce'), 'opacity')
    assert.match(await property('no-preference'), /scale/)
  })

  if (ENGINE === 'chromium')
    // 강제 색은 Playwright가 Chromium에서만 흉내 낸다
    it('keeps a visible edge around the panel and its icons in forced colours', async () => {
      const m = await mount('share-sheet', { forcedColors: 'active' })
      await noShare(m.page)
      await m.page.click('#share')
      await opened(m.page)
      assert.equal(await m.page.evaluate((s) => getComputedStyle(document.querySelector(s)).borderTopStyle, CONTENT), 'solid')
      assert.equal(await m.page.evaluate((s) => getComputedStyle(document.querySelector(`${s} [data-tobi=share-sheet-icon]`)).borderTopStyle, CONTENT), 'solid')
      await m.close()
    })
})
