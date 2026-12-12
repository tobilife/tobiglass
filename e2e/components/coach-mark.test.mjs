import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const CONTENT = '[data-slot=popover-content][data-tobi=coach-mark]'
const ARROW = '[data-tobi=coach-mark-arrow]'
const NEXT = '[data-tobi=coach-mark-next]'
const CLOSE = '[data-tobi=coach-mark-close]'
const focusOn = (page, s) => page.waitForFunction((s) => document.activeElement?.matches(s) ?? false, s, { timeout: 5000 })
async function opened(page, name) {
  const dialog = page.getByRole('dialog', { name, exact: true })
  await dialog.waitFor()
  await page.waitForFunction((s) => {
    const el = document.querySelector(s)
    return !!el && el.checkVisibility() && !el.hasAttribute('data-starting-style')
  }, CONTENT, { timeout: 5000 })
  return dialog
}
const closed = (page) =>
  page.waitForFunction((s) => {
    const el = document.querySelector(s)
    return !el || !el.checkVisibility()
  }, CONTENT, { timeout: 5000 })
/** 판은 앵커 아래에 있고, 화살표는 판 위 가장자리에서 앵커 가운데를 가리킨다 */
const pointsAt = (page, anchor) =>
  page.waitForFunction(
    ([a, c, r]) => {
      const at = document.querySelector(a).getBoundingClientRect()
      const box = document.querySelector(c)?.getBoundingClientRect()
      const arrow = document.querySelector(r)?.getBoundingClientRect()
      if (!box || !arrow || !arrow.width) return false
      return Math.abs(arrow.left + arrow.width / 2 - (at.left + at.width / 2)) <= 2 && box.top >= at.bottom && arrow.top >= at.bottom && arrow.top < box.top
    },
    [anchor, CONTENT, ARROW],
    { timeout: 5000 },
  )
async function start(page) {
  await tabTo(page, '#start')
  await page.keyboard.press('Enter')
  return opened(page, 'Search everything')
}

describe(`CoachMark (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly (${colorScheme})`, async () => {
      const m = await mount('coach-mark', { colorScheme })
      await assertClean(assert, m)
      assert.equal(await m.page.locator(CONTENT).count(), 0)
      await m.close()
    })

  it('opens at the first anchor as a non-modal dialog named by its title, with focus on Next', async () => {
    const m = await mount('coach-mark')
    const dialog = await start(m.page)
    await focusOn(m.page, NEXT)
    assert.ok(await hasFocusRing(m.page))
    const tree = await dialog.ariaSnapshot()
    assert.match(tree, /Find files, people and settings\./)
    assert.match(tree, /1 of 2/)
    assert.match(tree, /- button "Next"[\s\S]*- button "Close"/)
    assert.equal(await dialog.getAttribute('aria-modal'), null)
    assert.equal(await m.page.evaluate(() => !!document.querySelector('#bar').closest('[inert]')), false, 'the page stays usable')
    await pointsAt(m.page, '#search')
    await m.close()
  })

  it('moves to the next anchor with Next, keeps focus, and Done closes it and focuses the anchor', async () => {
    const m = await mount('coach-mark')
    await start(m.page)
    await focusOn(m.page, NEXT)
    await m.page.keyboard.press('Enter')
    await opened(m.page, 'Start something new')
    assert.equal(await m.page.textContent('[data-tobi=coach-mark-count]'), '2 of 2')
    assert.equal(await m.page.textContent(NEXT), 'Done')
    assert.equal(await m.page.textContent('#step'), '1')
    assert.equal(await m.page.evaluate((s) => document.activeElement?.matches(s), NEXT), true, 'focus stays on the button')
    await pointsAt(m.page, '#new')
    await m.page.keyboard.press('Enter')
    await closed(m.page)
    assert.equal(await m.page.textContent('#log'), 'done')
    await focusOn(m.page, '#new')
    await m.close()
  })

  it('closes with Escape and returns focus to what it points at', async () => {
    const m = await mount('coach-mark')
    await start(m.page)
    await focusOn(m.page, NEXT)
    await m.page.keyboard.press('Escape')
    await closed(m.page)
    assert.equal(await m.page.textContent('#log'), 'escape-key')
    await focusOn(m.page, '#search')
    await m.close()
  })

  it('closes from its close button, by keyboard and by pointer', async () => {
    const m = await mount('coach-mark')
    await start(m.page)
    await tabTo(m.page, CLOSE)
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('Enter')
    await closed(m.page)
    assert.equal(await m.page.textContent('#log'), 'close-press')
    await m.page.click('#start')
    await opened(m.page, 'Search everything')
    await m.page.click(CLOSE)
    await closed(m.page)
    await m.close()
  })

  it('takes presses 44 points around Next and the close button', async () => {
    const m = await mount('coach-mark')
    await start(m.page)
    // 열리며 커지는 동안에는 크기가 작게 잡힌다: 끝나기를 기다린다
    await m.page.waitForTimeout(500)
    // 보이는 단추보다 `pad`만큼 넓게 받는다: 위아래 끝 바로 안쪽을 눌러도 단추가 받고, 합친 높이는 44pt
    const hit = (s, pad) =>
      m.page.evaluate(
        ([s, pad]) => {
          const r = document.querySelector(s).getBoundingClientRect()
          const x = r.left + r.width / 2
          const at = (y) => document.elementFromPoint(x, y)?.closest(s) != null
          return at(r.top - pad + 0.5) && at(r.bottom + pad - 0.5) && r.height + pad * 2 >= 44
        },
        [s, pad],
      )
    assert.ok(await hit(NEXT, 4), 'Next')
    assert.ok(await hit(CLOSE, 8), 'Close')
    await m.close()
  })

  it('mirrors its footer right to left and still points at the anchor', async () => {
    for (const dir of ['ltr', 'rtl']) {
      const m = await mount('coach-mark', { dir })
      await start(m.page)
      assert.equal(await sideOf(m.page, '[data-tobi=coach-mark-count]', NEXT), dir === 'rtl' ? 'right' : 'left', `${dir}: count before Next`)
      assert.equal(await sideOf(m.page, CLOSE, '[data-slot=popover-title]'), dir === 'rtl' ? 'left' : 'right', `${dir}: close at the end`)
      await pointsAt(m.page, '#search')
      await m.close()
    }
  })

  it('draws the panel in glass', async () => {
    const m = await mount('coach-mark')
    await start(m.page)
    await m.page.waitForFunction((s) => document.querySelector(s)?.hasAttribute('data-tobiglass'), CONTENT, { timeout: 5000 })
    await m.close()
  })

  it('only fades in under reduced motion', async () => {
    const property = async (reducedMotion) => {
      const m = await mount('coach-mark', { reducedMotion })
      await start(m.page)
      const value = await m.page.evaluate((s) => getComputedStyle(document.querySelector(s)).transitionProperty, CONTENT)
      await m.close()
      return value
    }
    assert.equal(await property('reduce'), 'opacity')
    assert.match(await property('no-preference'), /scale/)
  })

  if (ENGINE === 'chromium')
    // 강제 색은 Playwright가 Chromium에서만 흉내 낸다
    it('keeps a visible edge and a solid pointer in forced colours', async () => {
      const m = await mount('coach-mark', { forcedColors: 'active' })
      await start(m.page)
      assert.equal(await m.page.evaluate((s) => getComputedStyle(document.querySelector(s)).borderTopStyle, CONTENT), 'solid')
      const [arrow, text] = await m.page.evaluate((s) => {
        const probe = document.createElement('span')
        probe.style.color = 'CanvasText'
        document.body.append(probe)
        return [getComputedStyle(document.querySelector(s)).backgroundColor, getComputedStyle(probe).color]
      }, ARROW)
      assert.equal(arrow, text)
      await m.close()
    })
})
