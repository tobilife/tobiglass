import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const CONTENT = '[data-slot=dialog-content][data-tobi=lightbox]'
const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const focusOn = (page, s) => page.waitForFunction((s) => document.activeElement?.matches(s) ?? false, s, { timeout: 5000 })
/** 열리고 들어오는 움직임까지 시작된 보기 창 */
async function opened(page, name = 'Trip photos') {
  const dialog = page.getByRole('dialog', { name, exact: true })
  await dialog.waitFor()
  await page.waitForFunction((s) => {
    const el = document.querySelector(s)
    return !!el && !el.hasAttribute('data-starting-style')
  }, CONTENT, { timeout: 5000 })
  return dialog
}
const gone = (page) => page.waitForFunction((s) => !document.querySelector(s), CONTENT, { timeout: 5000 })
const showing = (page, text) => page.waitForFunction((t) => document.querySelector('[data-tobi=lightbox-counter]')?.textContent === t, text, { timeout: 5000 })
const alt = (page) => page.getAttribute(`${CONTENT} img`, 'alt')
const inert = (page) => page.evaluate(() => !!document.querySelector('#thumbs').closest('[inert]'))
const locked = (page) => page.evaluate(() => [document.documentElement, document.body].some((el) => getComputedStyle(el).overflowY === 'hidden'))

describe(`Lightbox (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every thumbnail named (${colorScheme})`, async () => {
      const m = await mount('lightbox', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('names each thumbnail as a button that opens a dialog', async () => {
    const m = await mount('lightbox')
    const tree = await m.page.locator('#thumbs').ariaSnapshot()
    assert.match(tree, /- button "View Red dunes at dawn"[\s\S]*- button "View Blue sea under clouds"[\s\S]*- button "View Green hills in the rain"/)
    assert.equal(await m.page.getAttribute('.t1', 'aria-haspopup'), 'dialog')
    // 모달 다이얼로그의 여는 단추에는 UI SDK가 aria-expanded를 달지 않는다
    assert.equal(await m.page.getAttribute('.t1', 'aria-expanded'), null)
    await m.close()
  })

  it('opens full screen at the pressed picture as a labelled modal that locks the page', async () => {
    const m = await mount('lightbox')
    // 잠금이 의미 있으려면 페이지가 스크롤될 수 있어야 한다
    assert.ok(await m.page.evaluate(() => document.documentElement.scrollHeight > innerHeight))
    assert.equal(await locked(m.page), false)
    await m.page.click('.t1')
    const dialog = await opened(m.page)
    // 연 단추만 열린 표시를 단다
    assert.equal(await m.page.evaluate(() => [document.querySelector('.t1').hasAttribute('data-open'), document.querySelector('.t0').hasAttribute('data-open')].join()), 'true,false')
    const tree = await dialog.ariaSnapshot()
    assert.match(tree, /- img "Blue sea under clouds"/)
    assert.match(tree, /2 of 3/)
    assert.match(tree, /- button "Previous image"[\s\S]*- button "Next image"[\s\S]*- button "Close"/)
    assert.equal(await dialog.getByRole('img', { name: 'Blue sea under clouds' }).isVisible(), true)
    // 화면 전체: 스크롤 막대 자리만 빼고 뷰포트를 덮는다
    // 커지며 들어오는 동안에는 작게 잡힌다: 다 커질 때까지 기다린다
    await m.page.waitForFunction((s) => {
      const r = document.querySelector(s).getBoundingClientRect()
      return Math.abs(r.left) < 1 && Math.abs(r.top) < 1 && r.width >= document.documentElement.clientWidth - 1 && r.height >= innerHeight - 1
    }, CONTENT, { timeout: 5000 })
    assert.equal(await dialog.evaluate((el) => el.contains(document.activeElement)), true, 'focus moves in')
    assert.equal(await inert(m.page), true, 'the page behind is inert')
    assert.equal(await locked(m.page), true, 'the page behind does not scroll')
    await m.page.mouse.move(320, 360)
    await m.page.mouse.wheel(0, 800)
    await m.page.waitForTimeout(250)
    assert.equal(await m.page.evaluate(() => scrollY), 0)
    await m.close()
  })

  it('steps with the arrow keys, Home and End, and stops at the ends', async () => {
    const m = await mount('lightbox')
    await tabTo(m.page, '.t0')
    await m.page.keyboard.press('Enter')
    await opened(m.page)
    await showing(m.page, '1 of 3')
    assert.equal(await m.page.getAttribute('[data-step=previous]', 'aria-disabled'), 'true')
    await m.page.keyboard.press('ArrowRight')
    await showing(m.page, '2 of 3')
    assert.equal(await alt(m.page), 'Blue sea under clouds')
    assert.equal(await m.page.textContent('#shown'), '1')
    await m.page.keyboard.press('End')
    await showing(m.page, '3 of 3')
    assert.equal(await m.page.getAttribute('[data-step=next]', 'aria-disabled'), 'true')
    await m.page.keyboard.press('ArrowRight')
    await m.page.waitForTimeout(150)
    assert.equal(await m.page.textContent('[data-tobi=lightbox-counter]'), '3 of 3', 'no wrap without loop')
    await m.page.keyboard.press('ArrowLeft')
    await showing(m.page, '2 of 3')
    await m.page.keyboard.press('Home')
    await showing(m.page, '1 of 3')
    assert.equal(await alt(m.page), 'Red dunes at dawn')
    assert.equal(await m.page.textContent('#shown'), '0')
    await m.close()
  })

  it('wraps around when it loops', async () => {
    const m = await mount('lightbox')
    await m.page.click('.loop')
    await opened(m.page, 'Looping photos')
    await showing(m.page, '3 of 3')
    assert.equal(await m.page.getAttribute('[data-step=next]', 'aria-disabled'), null)
    await m.page.keyboard.press('ArrowRight')
    await showing(m.page, '1 of 3')
    await m.page.keyboard.press('ArrowLeft')
    await showing(m.page, '3 of 3')
    await m.close()
  })

  it('reaches the round buttons by Tab with a visible ring, presses them by keyboard, and keeps 44 point targets', async () => {
    const m = await mount('lightbox')
    await tabTo(m.page, '.t0')
    await m.page.keyboard.press('Enter')
    await opened(m.page)
    await tabTo(m.page, '[data-step=next]')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('Enter')
    await showing(m.page, '2 of 3')
    await m.page.keyboard.press('Space')
    await showing(m.page, '3 of 3')
    // 끝에 닿아도 단추는 초점을 잃지 않는다
    assert.equal(await m.page.evaluate(() => document.activeElement?.getAttribute('data-step')), 'next')
    for (const s of ['[data-step=previous]', '[data-step=next]', `${CONTENT} [data-slot=dialog-close]`]) {
      const b = await rect(m.page, s)
      assert.ok(b.width >= 44 && b.height >= 44, `${s} ${JSON.stringify(b)}`)
    }
    await m.close()
  })

  it('steps with the pointer too', async () => {
    const m = await mount('lightbox')
    await m.page.click('.t0')
    await opened(m.page)
    await m.page.click('[data-step=next]')
    await showing(m.page, '2 of 3')
    await m.page.click('[data-step=previous]')
    await showing(m.page, '1 of 3')
    await m.close()
  })

  it('closes with Escape and the close button, returning focus to the thumbnail and releasing the page', async () => {
    const m = await mount('lightbox')
    await m.page.click('.t2')
    await opened(m.page)
    await m.page.keyboard.press('Escape')
    await gone(m.page)
    await focusOn(m.page, '.t2')
    assert.equal(await inert(m.page), false)
    assert.equal(await locked(m.page), false)
    await m.page.focus('.t1')
    await m.page.keyboard.press('Enter')
    await opened(m.page)
    await tabTo(m.page, `${CONTENT} [data-slot=dialog-close]`)
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('Enter')
    await gone(m.page)
    await focusOn(m.page, '.t1')
    await m.page.click('.t0')
    await opened(m.page)
    await m.page.click(`${CONTENT} [data-slot=dialog-close]`)
    await gone(m.page)
    await m.close()
  })

  it('mirrors right to left: previous on the right, flipped chevrons, and arrows that follow reading order', async () => {
    for (const dir of ['ltr', 'rtl']) {
      const m = await mount('lightbox', { dir })
      await m.page.click('.t1')
      await opened(m.page)
      assert.equal(await sideOf(m.page, '[data-step=previous]', '[data-step=next]'), dir === 'rtl' ? 'right' : 'left', `${dir}: previous side`)
      const scale = await m.page.evaluate(() => getComputedStyle(document.querySelector('[data-step=next] svg')).scale)
      assert.equal(scale, dir === 'rtl' ? '-1 1' : 'none', `${dir}: chevron`)
      await m.page.keyboard.press('ArrowLeft')
      await showing(m.page, dir === 'rtl' ? '3 of 3' : '1 of 3')
      await m.close()
    }
  })

  it('draws the round buttons in glass', async () => {
    const m = await mount('lightbox')
    await m.page.click('.t0')
    await opened(m.page)
    await m.page.waitForFunction(() => ['[data-step=previous]', '[data-step=next]', '[data-tobi=lightbox] [data-slot=dialog-close]'].every((s) => document.querySelector(s)?.hasAttribute('data-tobiglass')), null, { timeout: 5000 })
    await m.close()
  })

  it('only fades in under reduced motion', async () => {
    const property = async (reducedMotion) => {
      const m = await mount('lightbox', { reducedMotion })
      await m.page.click('.t0')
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
    it('keeps visible edges on the round buttons in forced colours', async () => {
      const m = await mount('lightbox', { forcedColors: 'active' })
      await m.page.click('.t0')
      await opened(m.page)
      assert.equal(await m.page.evaluate((s) => getComputedStyle(document.querySelector(`${s} [data-slot=dialog-close]`)).borderTopStyle, CONTENT), 'solid')
      assert.equal(await m.page.evaluate(() => getComputedStyle(document.querySelector('[data-step=next]')).borderTopStyle), 'solid')
      await m.close()
    })
})
