import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const TRIGGER = '#d [data-tobi=disclosure-trigger]'
const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const expanded = (page, s) => page.waitForFunction(([s, v]) => document.querySelector(s)?.getAttribute('aria-expanded') === v, [s, 'true'], { timeout: 5000 })
const collapsed = (page, s) => page.waitForFunction(([s, v]) => document.querySelector(s)?.getAttribute('aria-expanded') === v, [s, 'false'], { timeout: 5000 })
const shows = (page, s, text) => page.waitForFunction(([s, t]) => document.querySelector(s)?.textContent === t, [s, text], { timeout: 5000 })

/** 단추를 누르고 0.8초 동안 프레임마다 내용 칸의 높이를 잰다. 끝에 다 열린 높이(안쪽 내용의 높이)도 돌려준다 */
const openAndSample = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        document.querySelector('#d [data-tobi=disclosure-trigger]').click()
        const samples = []
        const start = performance.now()
        const tick = () => {
          const panel = document.querySelector('#d [data-tobi=disclosure-panel]')
          if (panel) samples.push(panel.getBoundingClientRect().height)
          if (performance.now() - start < 800) requestAnimationFrame(tick)
          else resolve({ samples, full: panel.firstElementChild.getBoundingClientRect().height })
        }
        requestAnimationFrame(tick)
      }),
  )

// 프레임 수에 기대지 않고 높이 전환 자체를 읽는다: CI의 Firefox는 800ms 동안 프레임을 두 번만 그리기도 한다
const heightTransition = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        document.querySelector('#d [data-tobi=disclosure-trigger]').click()
        const start = performance.now()
        const look = () => {
          const panel = document.querySelector('#d [data-tobi=disclosure-panel]')
          const t = panel?.getAnimations().find((a) => a.transitionProperty === 'height')
          if (t) {
            const [from, to] = t.effect.getKeyframes().map((k) => parseFloat(k.height))
            const duration = t.effect.getComputedTiming().duration
            t.pause()
            t.currentTime = duration / 2
            const mid = panel.getBoundingClientRect().height
            t.finish()
            requestAnimationFrame(() =>
              resolve({ from, to, mid, final: panel.getBoundingClientRect().height, full: panel.firstElementChild.getBoundingClientRect().height }),
            )
          } else if (performance.now() - start > 3000) reject(new Error(`no height transition, panel ${panel ? panel.outerHTML.slice(0, 200) : 'missing'}`))
          else setTimeout(look, 5)
        }
        look()
      }),
  )

describe(`Disclosure (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every button named (${colorScheme})`, async () => {
      const m = await mount('disclosure', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as buttons named by their text that say whether they are expanded', async () => {
    const m = await mount('disclosure')
    const tree = await m.page.locator('#root').ariaSnapshot()
    assert.match(tree, /- button "Shipping details"/)
    assert.match(tree, /- button "Returns" \[expanded\]/)
    assert.match(tree, /- button "Locked section" \[disabled\]/)
    assert.equal(await m.page.getAttribute(TRIGGER, 'aria-expanded'), 'false')
    assert.equal(await m.page.locator('#content').count(), 0)
    await m.close()
  })

  it('opens with Enter and closes with Space, pointing the button at its panel, with a focus ring', async () => {
    const m = await mount('disclosure')
    await tabTo(m.page, TRIGGER)
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('Enter')
    await expanded(m.page, TRIGGER)
    await shows(m.page, '#state', 'true')
    await m.page.locator('#content').waitFor()
    const panel = await m.page.evaluate(() => document.querySelector('#d [data-tobi=disclosure-panel]').id)
    assert.ok(panel)
    assert.equal(await m.page.getAttribute(TRIGGER, 'aria-controls'), panel)
    await m.page.keyboard.press('Space')
    await collapsed(m.page, TRIGGER)
    await shows(m.page, '#state', 'false')
    await m.page.waitForFunction(() => !document.querySelector('#content'), null, { timeout: 5000 })
    await m.close()
  })

  it('opens and closes by pointer on a 44 point row', async () => {
    const m = await mount('disclosure')
    const b = await rect(m.page, TRIGGER)
    assert.ok(b.height >= 44, JSON.stringify(b))
    await m.page.mouse.click(b.left + b.width / 2, b.top + b.height / 2)
    await expanded(m.page, TRIGGER)
    await m.page.locator('#content').waitFor()
    await m.page.mouse.click(b.left + b.width / 2, b.top + b.height / 2)
    await collapsed(m.page, TRIGGER)
    await m.close()
  })

  it('stays shut when disabled, by pointer and by key, yet keeps its focus', async () => {
    const m = await mount('disclosure')
    const off = '#off [data-tobi=disclosure-trigger]'
    await tabTo(m.page, off)
    await m.page.keyboard.press('Enter')
    await m.page.keyboard.press('Space')
    // aria-disabled 단추는 Playwright가 꺼진 것으로 보아 기다린다: 억지로 누른다
    await m.page.click(off, { force: true })
    await m.page.waitForTimeout(200)
    assert.equal(await m.page.getAttribute(off, 'aria-expanded'), 'false')
    assert.equal(await m.page.locator('#locked').count(), 0)
    await m.close()
  })

  it('grows the panel from closed to its full height', async () => {
    const m = await mount('disclosure', { reducedMotion: 'no-preference' })
    const { from, to, mid, final, full } = await heightTransition(m.page)
    assert.ok(full > 100, `full ${full}`)
    assert.ok(from < 1, `starts at ${from}`)
    assert.ok(Math.abs(to - full) <= 1, `heads for ${to} not ${full}`)
    assert.ok(mid > 1 && mid < full - 1, `halfway it is ${mid}`)
    assert.ok(Math.abs(final - full) <= 1, `ends at ${final} not ${full}`)
    await m.close()
  })

  it('opens at its full height at once under reduced motion, and the chevron turns without a transition', async () => {
    const m = await mount('disclosure', { reducedMotion: 'reduce' })
    const { samples, full } = await openAndSample(m.page)
    assert.ok(samples.length > 0)
    assert.ok(
      samples.every((h) => Math.abs(h - full) <= 1),
      `heights ${samples.join(' ')} vs ${full}`,
    )
    const duration = (page) => page.evaluate(() => getComputedStyle(document.querySelector('#d [data-tobi=disclosure-chevron]')).transitionDuration)
    assert.match(await duration(m.page), /^0s(, 0s)*$/)
    await m.close()
    const n = await mount('disclosure', { reducedMotion: 'no-preference' })
    assert.doesNotMatch(await duration(n.page), /^0s(, 0s)*$/)
    await n.close()
  })

  it('runs right to left: the chevron sits at the start and is mirrored, turning down either way', async () => {
    for (const [dir, side, scale, turned] of [
      ['ltr', 'left', 'none', '90deg'],
      ['rtl', 'right', '-1 1', '-90deg'],
    ]) {
      const m = await mount('disclosure', { dir })
      const chevron = '#d [data-tobi=disclosure-chevron]'
      assert.equal(await sideOf(m.page, chevron, '#d [data-tobi=disclosure-label]'), side, dir)
      assert.equal(await m.page.evaluate((s) => getComputedStyle(document.querySelector(s)).scale, chevron), scale, dir)
      assert.equal(await m.page.evaluate((s) => getComputedStyle(document.querySelector(s)).rotate, chevron), 'none', dir)
      await m.page.click(TRIGGER)
      await m.page.waitForFunction(([s, r]) => getComputedStyle(document.querySelector(s)).rotate === r, [chevron, turned], { timeout: 5000 })
      await m.close()
    }
  })
})
