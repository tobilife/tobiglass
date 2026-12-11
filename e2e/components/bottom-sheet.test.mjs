import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const HANDLE = (s) => `${s} [data-slot=drawer-handle]`
const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const focusOn = (page, s) => page.waitForFunction((s) => document.activeElement?.matches(s) ?? false, s, { timeout: 5000 })
const closed = (page, s) => page.waitForFunction((s) => !document.querySelector(s), s, { timeout: 5000 })
/**
 * 판이 `point`(UI SDK의 data-snap-point)에 서서 멈췄다: 위 변이 그 지점 높이에 있다.
 * `0.5`는 화면의 반, `content`는 판의 높이 전부. 끌기 엔진이 움직이는 중에는 읽지 않는다
 */
const restsAt = (page, s, point) =>
  page.waitForFunction(
    ([s, point]) => {
      const el = document.querySelector(s)
      if (!el || !el.hasAttribute('data-open') || !el.checkVisibility() || el.getAttribute('data-snap-point') !== point) return false
      const r = el.getBoundingClientRect()
      const v = el.parentElement.getBoundingClientRect()
      const shown = point === 'content' ? r.height : v.height * Number(point)
      return getComputedStyle(el).opacity === '1' && Math.abs(v.bottom - r.top - shown) < 2
    },
    [s, point],
    { timeout: 5000 },
  )
const detentIs = (page, text) => page.waitForFunction((t) => document.querySelector('#detent').textContent === t, text, { timeout: 5000 })

describe(`BottomSheet (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with its triggers named (${colorScheme})`, async () => {
      const m = await mount('bottom-sheet', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('opens as a modal glass dialog, named by its title, at the medium detent with a named grab handle', async () => {
    const m = await mount('bottom-sheet')
    await m.page.click('.t-route')
    const dialog = m.page.getByRole('dialog', { name: 'Route', exact: true })
    await dialog.waitFor()
    await restsAt(m.page, '.c-route', '0.5')
    assert.equal(await dialog.getAttribute('aria-modal'), 'true')
    assert.match(await dialog.ariaSnapshot(), /- button "Resize"[\s\S]*- heading "Route"[\s\S]*- button "Done"[\s\S]*- button "Close"/)
    assert.equal(await m.page.getAttribute(HANDLE('.c-route'), 'aria-controls'), await m.page.getAttribute('.c-route', 'id'))
    await m.page.waitForFunction(() => document.querySelector('.c-route')?.hasAttribute('data-tobiglass'))
    await m.close()
  })

  it('steps between detents from the handle with arrow keys, Home, End and a press, with a visible ring', async () => {
    const m = await mount('bottom-sheet')
    await tabTo(m.page, '.t-route')
    await m.page.keyboard.press('Enter')
    await restsAt(m.page, '.c-route', '0.5')
    await m.page.waitForFunction(() => document.querySelector('.c-route').contains(document.activeElement))
    if (!(await m.page.evaluate((s) => document.activeElement.matches(s), HANDLE('.c-route')))) await tabTo(m.page, HANDLE('.c-route'), 6)
    assert.ok(await hasFocusRing(m.page), 'ring on the handle')
    await m.page.keyboard.press('ArrowUp')
    await restsAt(m.page, '.c-route', 'content')
    await detentIs(m.page, 'large')
    await m.page.keyboard.press('Home')
    await restsAt(m.page, '.c-route', '0.5')
    await detentIs(m.page, 'medium')
    await m.page.keyboard.press('End')
    await restsAt(m.page, '.c-route', 'content')
    await detentIs(m.page, 'large')
    await m.page.keyboard.press('ArrowDown')
    await restsAt(m.page, '.c-route', '0.5')
    await detentIs(m.page, 'medium')
    // 누르면 다음 지점으로: 마지막에서는 처음으로 돈다
    await m.page.keyboard.press('Enter')
    await restsAt(m.page, '.c-route', 'content')
    await m.page.click(HANDLE('.c-route'))
    await restsAt(m.page, '.c-route', '0.5')
    await detentIs(m.page, 'medium')
    await m.close()
  })

  it('gives the slim handle a 44 point target', async () => {
    const m = await mount('bottom-sheet')
    await m.page.click('.t-route')
    await restsAt(m.page, '.c-route', '0.5')
    const h = await rect(m.page, HANDLE('.c-route'))
    const hits = await m.page.evaluate(
      ([s, h]) => {
        const grip = document.querySelector(s)
        const x = h.x + h.width / 2
        return [h.top - 8, h.bottom + 26, h.top + h.height / 2].map((y) => grip.contains(document.elementFromPoint(x, y)))
      },
      [HANDLE('.c-route'), h],
    )
    assert.deepEqual(hits, [true, true, true])
    const close = await rect(m.page, '.c-route [data-tobi=bottom-sheet-close]')
    assert.ok(close.width >= 44 && close.height >= 44, JSON.stringify(close))
    await m.close()
  })

  it('closes with Escape, the close button and Done, and gives focus back to the trigger', async () => {
    const m = await mount('bottom-sheet')
    await tabTo(m.page, '.t-route')
    await m.page.keyboard.press('Enter')
    await restsAt(m.page, '.c-route', '0.5')
    for (let i = 0; i < 4; i++) {
      await m.page.keyboard.press('Tab')
      assert.ok(await m.page.evaluate(() => document.querySelector('.c-route').contains(document.activeElement)), `Tab ${i} stays inside`)
    }
    await m.page.keyboard.press('Escape')
    await closed(m.page, '.c-route')
    await focusOn(m.page, '.t-route')
    await m.page.keyboard.press('Enter')
    await restsAt(m.page, '.c-route', '0.5')
    await tabTo(m.page, '.c-route [data-tobi=bottom-sheet-close]', 6)
    assert.ok(await hasFocusRing(m.page), 'ring on Close')
    await m.page.keyboard.press('Enter')
    await closed(m.page, '.c-route')
    await focusOn(m.page, '.t-route')
    await m.page.click('.t-route')
    await restsAt(m.page, '.c-route', '0.5')
    await m.page.click('.x-done')
    await closed(m.page, '.c-route')
    await m.close()
  })

  it('leaves the page usable below undimmedUntil, and turns modal above it', async () => {
    const m = await mount('bottom-sheet')
    await m.page.click('.t-near')
    await restsAt(m.page, '.c-near', '0.5')
    assert.equal(await m.page.getAttribute('.c-near', 'aria-modal'), null)
    await m.page.click('#behind')
    await m.page.waitForFunction(() => document.querySelector('#clicks').textContent === '1')
    await m.page.focus(HANDLE('.c-near'))
    await m.page.keyboard.press('ArrowUp')
    await restsAt(m.page, '.c-near', 'content')
    await m.page.waitForFunction(() => document.querySelector('.c-near')?.getAttribute('aria-modal') === 'true')
    // 모달이 되면 뒤 페이지는 초점을 받지 않는다
    await m.page.evaluate(() => document.querySelector('#behind').focus())
    await m.page.waitForTimeout(200)
    assert.notEqual(await m.page.evaluate(() => document.activeElement?.id), 'behind', 'the page behind is out of reach while modal')
    await m.close()
  })

  it('keeps the handle centred and the close button at the inline end, right to left too', async () => {
    for (const [dir, end] of [
      ['ltr', 'right'],
      ['rtl', 'left'],
    ]) {
      const m = await mount('bottom-sheet', { dir })
      await m.page.click('.t-route')
      await restsAt(m.page, '.c-route', '0.5')
      const [h, c] = [await rect(m.page, HANDLE('.c-route')), await rect(m.page, '.c-route')]
      assert.ok(Math.abs(h.x + h.width / 2 - (c.x + c.width / 2)) < 1, `${dir}: handle centred`)
      assert.equal(await sideOf(m.page, '.c-route [data-tobi=bottom-sheet-close]', '.c-route [data-slot=drawer-title]'), end, dir)
      await m.close()
    }
  })

  it('slides up, and only fades under reduced motion', async () => {
    for (const [reducedMotion, slides] of [
      ['no-preference', true],
      ['reduce', false],
    ]) {
      const m = await mount('bottom-sheet', { reducedMotion })
      // UI SDK는 시트를 Web Animations로 움직인다: 판에 건 키프레임의 속성 이름을 모은다
      await m.page.evaluate(() => {
        window.moved = []
        const animate = Element.prototype.animate
        Element.prototype.animate = function (frames, options) {
          if (this.matches?.('[data-slot=drawer-content][data-tobi=bottom-sheet]')) window.moved.push(...Object.keys(Array.isArray(frames) ? Object.assign({}, ...frames) : (frames ?? {})))
          return animate.call(this, frames, options)
        }
      })
      await m.page.click('.t-route')
      await restsAt(m.page, '.c-route', '0.5')
      const moved = await m.page.evaluate(() => window.moved)
      assert.equal(moved.some((k) => k === 'translate' || k === 'transform'), slides, `${reducedMotion}: ${moved}`)
      if (!slides) assert.ok(moved.includes('opacity'), `fades: ${moved}`)
      await m.close()
    }
  })

  if (ENGINE === 'chromium')
    it('paints the handle in the text colour in forced colours, where its fill would vanish', async () => {
      const m = await mount('bottom-sheet', { forcedColors: 'active' })
      await m.page.click('.t-route')
      await restsAt(m.page, '.c-route', '0.5')
      const [handle, text] = await m.page.evaluate((s) => [getComputedStyle(document.querySelector(s)).backgroundColor, getComputedStyle(document.body).color], HANDLE('.c-route'))
      assert.equal(handle, text)
      await m.close()
    })
})
