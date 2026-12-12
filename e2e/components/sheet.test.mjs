import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'
import { clockProbe } from '../lib/clock.mjs'

after(shutdown)

const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const focusOn = (page, s) => page.waitForFunction((s) => document.activeElement?.matches(s) ?? false, s, { timeout: 5000 })
const closed = (page, s) => page.waitForFunction((s) => !document.querySelector(s), s, { timeout: 5000 })
const inside = (page, s) => page.evaluate((s) => document.querySelector(s).contains(document.activeElement), s)
/** 판이 열려 `edge`(left, right) 쪽 끝에 붙어 멈췄다: 화면을 덮는 뷰포트의 그 변과 맞닿는다. 끌기 엔진이 움직이는 중에는 읽지 않는다 */
const restsAt = (page, s, edge) =>
  page.waitForFunction(
    ([s, edge]) => {
      const el = document.querySelector(s)
      if (!el || !el.hasAttribute('data-open') || !el.checkVisibility()) return false
      const r = el.getBoundingClientRect()
      const v = el.parentElement.getBoundingClientRect()
      return getComputedStyle(el).opacity === '1' && r.width < v.width - 40 && (edge === 'right' ? Math.abs(r.right - v.right) < 1 : Math.abs(r.left - v.left) < 1)
    },
    [s, edge],
    { timeout: 5000 },
  ).catch(async (error) => {
    // 멈추지 않으면 어디서 멈췄는지 남긴다
    const state = await page.evaluate((s) => {
      const el = document.querySelector(s)
      if (!el) return { missing: true }
      const box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.right, r.width].map(Math.round) }
      return { open: el.hasAttribute('data-open'), visible: el.checkVisibility(), opacity: getComputedStyle(el).opacity, panel: box(el), parent: box(el.parentElement), parentScroll: el.parentElement.scrollLeft, focus: document.activeElement?.outerHTML.slice(0, 80), running: document.getAnimations().map((a) => a.playState) }
    }, s)
    // 문서 시계가 흐르는지도 남긴다: 멈췄으면 엔진이 그리기를 쉬고 있다
    state.clock = await clockProbe(page)
    throw new Error(`${s} never rested at the ${edge}: ${JSON.stringify(state)}`, { cause: error })
  })
const closedBy = (page, text) => page.waitForFunction((t) => document.querySelector('#closed').textContent === t, text, { timeout: 5000 })

describe(`Sheet (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with its triggers named (${colorScheme})`, async () => {
      const m = await mount('sheet', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('opens a modal glass dialog, named by its title, the full height of the screen at the inline end', async () => {
    const m = await mount('sheet')
    await m.page.click('.t-end')
    const dialog = m.page.getByRole('dialog', { name: 'Layer', exact: true })
    await dialog.waitFor()
    await restsAt(m.page, '.c-end', 'right')
    assert.equal(await dialog.getAttribute('aria-modal'), 'true')
    assert.match(await dialog.ariaSnapshot(), /- heading "Layer"[\s\S]*- textbox "Name"[\s\S]*- button "Done"[\s\S]*- button "Close"/)
    const r = await rect(m.page, '.c-end')
    const height = await m.page.evaluate(() => window.innerHeight)
    assert.ok(Math.abs(r.top) < 1 && Math.abs(r.bottom - height) < 1, `full height: ${r.top} ${r.bottom} of ${height}`)
    assert.ok(r.width >= 300 && r.width <= 381, `width ${r.width}`)
    await m.page.waitForFunction(() => document.querySelector('.c-end')?.hasAttribute('data-tobiglass'))
    const close = await rect(m.page, '.c-end [data-tobi=sheet-close]')
    assert.ok(close.width >= 44 && close.height >= 44, `close ${JSON.stringify(close)}`)
    await m.close()
  })

  it('comes from the start when asked, and mirrors both sides and its close button right to left', async () => {
    for (const [dir, end, start] of [
      ['ltr', 'right', 'left'],
      ['rtl', 'left', 'right'],
    ]) {
      const m = await mount('sheet', { dir })
      await m.page.click('.t-end')
      await restsAt(m.page, '.c-end', end)
      assert.equal(await sideOf(m.page, '.c-end [data-tobi=sheet-close]', '.c-end [data-slot=drawer-title]'), end, `${dir}: close at the inline end`)
      await m.page.keyboard.press('Escape')
      await closed(m.page, '.c-end')
      await m.page.click('.t-start')
      await restsAt(m.page, '.c-start', start)
      assert.equal(await m.page.getAttribute('.c-start [data-tobi=sheet-close]', 'aria-label'), 'Close library')
      await m.close()
    }
  })

  it('moves focus in, keeps Tab inside with a visible ring, closes with Escape and returns focus', async () => {
    const m = await mount('sheet')
    await tabTo(m.page, '.t-end')
    await m.page.keyboard.press('Enter')
    await restsAt(m.page, '.c-end', 'right')
    await m.page.waitForFunction(() => document.querySelector('.c-end').contains(document.activeElement))
    await tabTo(m.page, '.c-end [data-tobi=sheet-close]', 6)
    assert.ok(await hasFocusRing(m.page), 'ring on Close')
    for (let i = 0; i < 4; i++) {
      await m.page.keyboard.press('Tab')
      assert.ok(await inside(m.page, '.c-end'), `Tab ${i} stays inside`)
    }
    await m.page.keyboard.press('Escape')
    await closed(m.page, '.c-end')
    await focusOn(m.page, '.t-end')
    await closedBy(m.page, 'escape-key')
    await m.close()
  })

  it('closes from its close button and its own Done, by key and by pointer', async () => {
    const m = await mount('sheet')
    await m.page.click('.t-end')
    await restsAt(m.page, '.c-end', 'right')
    await m.page.click('.c-end [data-tobi=sheet-close]')
    await closed(m.page, '.c-end')
    await closedBy(m.page, 'close-press')
    // 닫히면 초점은 여는 단추로 돌아와 있다: 거기서 다시 Tab을 누르면 Firefox는 페이지 밖으로 나간다
    await focusOn(m.page, '.t-end')
    await m.page.keyboard.press('Enter')
    await restsAt(m.page, '.c-end', 'right')
    await tabTo(m.page, '.x-done', 6)
    await m.page.keyboard.press('Enter')
    await closed(m.page, '.c-end')
    await closedBy(m.page, 'close-press close-press')
    await focusOn(m.page, '.t-end')
    await m.close()
  })

  it('locks the page behind while open, and closes on a press outside', async () => {
    const m = await mount('sheet')
    await m.page.click('.t-end')
    await restsAt(m.page, '.c-end', 'right')
    await m.page.mouse.move(60, 400)
    await m.page.mouse.wheel(0, 600)
    await m.page.waitForTimeout(400)
    assert.equal(await m.page.evaluate(() => window.scrollY), 0, 'the page did not scroll')
    await m.page.mouse.click(60, 400)
    await closed(m.page, '.c-end')
    await closedBy(m.page, 'outside-press')
    // 닫힌 뒤에는 같은 휠이 페이지를 굴린다
    await m.page.mouse.wheel(0, 600)
    await m.page.waitForFunction(() => window.scrollY > 0, null, { timeout: 5000 })
    await m.close()
  })

  it('slides in, and only fades under reduced motion', async () => {
    for (const [reducedMotion, slides] of [
      ['no-preference', true],
      ['reduce', false],
    ]) {
      const m = await mount('sheet', { reducedMotion })
      // UI SDK는 시트를 Web Animations로 움직인다: 판에 건 키프레임의 속성 이름을 모은다
      await m.page.evaluate(() => {
        window.moved = []
        const animate = Element.prototype.animate
        Element.prototype.animate = function (frames, options) {
          if (this.matches?.('[data-slot=drawer-content][data-tobi=sheet]')) window.moved.push(...Object.keys(Array.isArray(frames) ? Object.assign({}, ...frames) : (frames ?? {})))
          return animate.call(this, frames, options)
        }
      })
      await m.page.click('.t-end')
      await restsAt(m.page, '.c-end', 'right')
      const moved = await m.page.evaluate(() => window.moved)
      assert.equal(moved.some((k) => k === 'translate' || k === 'transform'), slides, `${reducedMotion}: ${moved}`)
      if (!slides) assert.ok(moved.includes('opacity'), `fades: ${moved}`)
      await m.close()
    }
  })

  if (ENGINE === 'chromium')
    it('outlines its close button in forced colours, where its fill is dropped', async () => {
      for (const [forcedColors, width] of [
        ['none', '0px'],
        ['active', '1px'],
      ]) {
        const m = await mount('sheet', { forcedColors })
        await m.page.click('.t-end')
        await restsAt(m.page, '.c-end', 'right')
        assert.equal(await m.page.evaluate(() => getComputedStyle(document.querySelector('.c-end [data-tobi=sheet-close]')).borderTopWidth), width, forcedColors)
        await m.close()
      }
    })
})
