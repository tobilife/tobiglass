import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const style = (page, s, p) => page.evaluate(([s, p]) => getComputedStyle(document.querySelector(s)).getPropertyValue(p), [s, p])
const focusIs = (page, id) => page.waitForFunction((id) => document.activeElement?.id === id, id, { timeout: 5000 })
const marker = (id) => `#${id} [data-tobi=timeline-marker]`
const line = (id) => `#${id} [data-tobi=timeline-connector]`

describe(`Timeline (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly (${colorScheme})`, async () => {
      const m = await mount('timeline', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a named ordered list of events, each named by its title and described by its time and note', async () => {
    const m = await mount('timeline')
    assert.equal(await m.page.evaluate(() => document.querySelector('#order').tagName), 'OL')
    assert.equal(await m.page.getByRole('list', { name: 'Order history', exact: true }).count(), 1)
    assert.equal(await m.page.locator('#order').getByRole('listitem').count(), 4)
    assert.equal(await m.page.getByRole('listitem', { name: 'Shipped', exact: true }).count(), 1)
    assert.equal(await m.page.getAttribute('#shipped', 'aria-current'), 'step')
    assert.equal(await m.page.getAttribute('#packed', 'aria-current'), null)
    assert.equal(await m.page.evaluate(() => document.querySelector('#shipped').tagName), 'LI')
    assert.equal(await m.page.getAttribute('#shipped [data-slot=timeline-time]', 'datetime'), '2026-12-03T08:10')
    assert.equal(await m.page.evaluate(() => document.querySelector('#shipped [data-slot=timeline-time]').tagName), 'TIME')
    // 설명은 붙은 뒤에 이어진다: 때와 메모
    await m.page.waitForFunction(
      () => {
        const ids = (document.querySelector('#shipped').getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean)
        const text = ids.map((id) => document.getElementById(id)?.textContent).join('|')
        return text === 'Dec 3, 8:10 AM|With the courier.'
      },
      null,
      { timeout: 5000 },
    )
    // 점과 선은 읽지 않는다
    assert.equal(await m.page.getAttribute(marker('shipped'), 'aria-hidden'), 'true')
    assert.equal(await m.page.getAttribute(line('shipped'), 'aria-hidden'), 'true')
    await m.close()
  })

  it('takes one tab stop on the current event and moves with arrow keys, Home and End, with a focus ring', async () => {
    const m = await mount('timeline')
    await tabTo(m.page, '#order [role=listitem]')
    assert.equal(await m.page.evaluate(() => document.activeElement.id), 'shipped')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('ArrowDown')
    await focusIs(m.page, 'delivered')
    await m.page.keyboard.press('ArrowDown')
    await focusIs(m.page, 'ordered')
    await m.page.keyboard.press('ArrowUp')
    await focusIs(m.page, 'delivered')
    await m.page.keyboard.press('Home')
    await focusIs(m.page, 'ordered')
    await m.page.keyboard.press('End')
    await focusIs(m.page, 'delivered')
    await m.page.keyboard.press('Tab')
    await focusIs(m.page, 'after')
    await m.close()
  })

  it('draws a dot per event, told apart by shape, and a line from each dot down to the next', async () => {
    const m = await mount('timeline')
    // 끝난 일은 채운 점, 지금 일은 굵은 고리, 남은 일은 가는 고리
    assert.notEqual(await style(m.page, marker('ordered'), 'background-color'), await style(m.page, marker('delivered'), 'background-color'))
    assert.ok(parseFloat(await style(m.page, marker('shipped'), 'border-top-width')) > parseFloat(await style(m.page, marker('delivered'), 'border-top-width')))
    for (const [id, next] of [
      ['ordered', 'packed'],
      ['packed', 'shipped'],
      ['shipped', 'delivered'],
    ]) {
      const [dot, seg, nextDot] = [await rect(m.page, marker(id)), await rect(m.page, line(id)), await rect(m.page, marker(next))]
      assert.ok(seg.height > 10, `${id} line ${seg.height}`)
      assert.ok(seg.top >= dot.bottom - 1 && seg.top - dot.bottom <= 8, `${id} line starts under its dot`)
      assert.ok(seg.bottom <= nextDot.top + 1 && nextDot.top - seg.bottom <= 8, `${id} line reaches the next dot`)
      assert.ok(Math.abs(seg.left + seg.width / 2 - (dot.left + dot.width / 2)) <= 1, `${id} line centred under its dot`)
    }
    assert.equal(await style(m.page, line('delivered'), 'display'), 'none')
    await m.close()
  })

  it('runs right to left: dots and line on the right of the text', async () => {
    for (const [dir, side] of [
      ['ltr', 'left'],
      ['rtl', 'right'],
    ]) {
      const m = await mount('timeline', { dir })
      assert.equal(await sideOf(m.page, marker('shipped'), '#shipped [data-slot=timeline-title]'), side, dir)
      const [dot, seg] = [await rect(m.page, marker('packed')), await rect(m.page, line('packed'))]
      assert.ok(Math.abs(seg.left + seg.width / 2 - (dot.left + dot.width / 2)) <= 1, `${dir} line centred under its dot`)
      await m.close()
    }
  })

  if (ENGINE === 'chromium')
    it('keeps the line in system colours in forced colours', async () => {
      const m = await mount('timeline', { forcedColors: 'active' })
      const [done, todo, text, highlight] = await m.page.evaluate(() => {
        const probe = (c) => {
          const s = document.createElement('span')
          s.style.backgroundColor = c
          document.body.append(s)
          return getComputedStyle(s).backgroundColor
        }
        const bg = (s) => getComputedStyle(document.querySelector(s)).backgroundColor
        return [bg('#ordered [data-tobi=timeline-connector]'), bg('#shipped [data-tobi=timeline-connector]'), probe('CanvasText'), probe('Highlight')]
      })
      assert.equal(done, highlight)
      assert.equal(todo, text)
      await m.close()
    })
})
