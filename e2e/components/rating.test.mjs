import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const star = (id, n) => `#${id} [data-slot=rating-item]:nth-child(${n})`
const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const focused = (page) => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '')
const sent = (page, form, name) => page.evaluate(([f, n]) => new FormData(document.querySelector(f)).get(n), [form, name])
/** 출력이 `text`가 될 때까지 기다린다 (React가 다시 그린 뒤) */
const shows = (page, s, text) => page.waitForFunction(([s, t]) => document.querySelector(s)?.textContent === t, [s, text], { timeout: 5000 })
const fill = (page, s) => page.evaluate((s) => getComputedStyle(document.querySelector(s)).getPropertyValue('--rating-fill').trim(), s)

describe(`Rating (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every star named (${colorScheme})`, async () => {
      const m = await mount('rating', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a named radio group of stars, and a read-only score as one named image', async () => {
    const m = await mount('rating')
    const score = await m.page.locator('#score').ariaSnapshot()
    assert.match(score, /- radiogroup "Score"/)
    assert.match(score, /- radio "1 star"/)
    assert.match(score, /- radio "3 stars" \[checked\]/)
    assert.match(await m.page.locator('#half').ariaSnapshot(), /- radio "2.5 stars" \[checked\]/)
    const avg = await m.page.locator('#avg').ariaSnapshot()
    assert.match(avg, /- img "Rated 4.2 out of 5"/)
    assert.doesNotMatch(avg, /radio/)
    await m.close()
  })

  it('takes one tab stop on the checked star, moves with arrows and shows a focus ring', async () => {
    const m = await mount('rating')
    await tabTo(m.page, '#score [role=radio]')
    assert.equal(await focused(m.page), '3 stars')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('ArrowRight')
    await shows(m.page, '#value', '4')
    assert.equal(await focused(m.page), '4 stars')
    assert.equal(await sent(m.page, '#f', 'score'), '4')
    await m.page.keyboard.press('ArrowLeft')
    await m.page.keyboard.press('ArrowLeft')
    await shows(m.page, '#value', '2')
    assert.equal(await fill(m.page, star('score', 2)), '1')
    assert.equal(await fill(m.page, star('score', 3)), '0')
    // 탭 자리는 하나: Tab 한 번이면 묶음을 떠난다
    await m.page.keyboard.press('Tab')
    assert.equal(await m.page.evaluate(() => !!document.activeElement?.closest('#score')), false)
    await m.close()
  })

  it('picks a score by pointer on a 44 point star', async () => {
    const m = await mount('rating')
    const b = await rect(m.page, star('score', 5))
    assert.ok(b.width >= 44 && b.height >= 44, JSON.stringify(b))
    await m.page.mouse.click(b.left + b.width / 2, b.top + b.height / 2)
    await shows(m.page, '#value', '5')
    assert.equal(await sent(m.page, '#f', 'score'), '5')
    await m.close()
  })

  it('picks half stars by arrows, and by the first half of a star', async () => {
    const m = await mount('rating')
    assert.equal(await fill(m.page, star('half', 3)), '0.5')
    // 키보드로: 탭 자리는 고른 반쪽에 있고, 화살표는 반 별씩 간다
    await tabTo(m.page, '#half [role=radio]')
    assert.equal(await focused(m.page), '2.5 stars')
    await m.page.keyboard.press('ArrowRight')
    assert.equal(await focused(m.page), '3 stars')
    assert.equal(await sent(m.page, '#h', 'half'), '3')
    const b = await rect(m.page, star('half', 4))
    // 반쪽 하나도 24px 이상 (WCAG 2.5.8)
    assert.ok(b.width / 2 >= 24 && b.height >= 44, JSON.stringify(b))
    await m.page.mouse.click(b.left + b.width / 4, b.top + b.height / 2)
    assert.equal(await sent(m.page, '#h', 'half'), '3.5')
    assert.equal(await fill(m.page, star('half', 4)), '0.5')
    await m.close()
  })

  it('fills a read-only average partway and keeps it out of the tab order', async () => {
    const m = await mount('rating')
    assert.equal(await fill(m.page, star('avg', 5)), '0.2')
    const focusable = await m.page.evaluate(() => [...document.querySelectorAll('#avg [role=radio], #off [role=radio]')].filter((r) => r.tabIndex >= 0 && !r.disabled && !r.closest('[inert]')).length)
    assert.equal(focusable, 0)
    await m.close()
  })

  it('ignores presses when disabled', async () => {
    const m = await mount('rating')
    const b = await rect(m.page, star('off', 5))
    await m.page.mouse.click(b.left + b.width / 2, b.top + b.height / 2)
    assert.match(await m.page.locator('#off').ariaSnapshot(), /- radio "2 stars" \[checked\]/)
    await m.close()
  })

  it('runs right to left: the first star on the right, arrows following reading order, fill from the right', async () => {
    for (const [dir, side, more] of [
      ['ltr', 'left', 'ArrowRight'],
      ['rtl', 'right', 'ArrowLeft'],
    ]) {
      const m = await mount('rating', { dir })
      assert.equal(await sideOf(m.page, star('score', 1), star('score', 5)), side, dir)
      await tabTo(m.page, '#score [role=radio]')
      await m.page.keyboard.press(more)
      await shows(m.page, '#value', '4')
      // 반 별은 글 시작 쪽 절반이 칠해진다: 잘라 내는 쪽은 글 끝 쪽
      const clipped = await m.page.evaluate((s) => {
        const clip = getComputedStyle(document.querySelector(`${s} [data-tobi=rating-fill]`)).clipPath
        const parts = clip.replace(/^inset\(|\)$/g, '').match(/calc\([^)]*\)|\S+/g)
        const zero = (v) => /^0(px|%)?$/.test(v)
        return zero(parts[1]) && !zero(parts[3]) ? 'left' : zero(parts[3]) && !zero(parts[1]) ? 'right' : clip
      }, star('half', 3))
      // ltr: 오른쪽을 잘라 왼쪽이 칠해진다 (inset의 오른쪽 값이 0이 아니다)
      assert.equal(clipped, dir === 'ltr' ? 'right' : 'left', dir)
      await m.close()
    }
  })

  it('stops the fill transition under reduced motion', async () => {
    const still = /^0s(, 0s)*$/
    const duration = (page) => page.evaluate(() => getComputedStyle(document.querySelector('#score [data-tobi=rating-fill]')).transitionDuration)
    const m = await mount('rating', { reducedMotion: 'reduce' })
    assert.match(await duration(m.page), still)
    await m.close()
    const n = await mount('rating', { reducedMotion: 'no-preference' })
    assert.doesNotMatch(await duration(n.page), still)
    await n.close()
  })

  if (ENGINE === 'chromium')
    it('paints filled stars in a system colour in forced colours', async () => {
      const m = await mount('rating', { forcedColors: 'active' })
      const [paint, highlight] = await m.page.evaluate(() => {
        const probe = document.createElement('span')
        probe.style.color = 'Highlight'
        document.body.append(probe)
        return [getComputedStyle(document.querySelector('#score [data-tobi=rating-fill]')).fill, getComputedStyle(probe).color]
      })
      assert.equal(paint, highlight)
      await m.close()
    })
})
