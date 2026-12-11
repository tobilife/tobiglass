import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, sideOf, styleOf } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

// 이 페이지에서 색 하나(토큰이나 시스템 색)가 무슨 색으로 계산되는가
const colour = (page, value) =>
  page.evaluate((v) => {
    const probe = document.createElement('i')
    probe.style.color = v
    document.getElementById('root').append(probe)
    const c = getComputedStyle(probe).color
    probe.remove()
    return c
  }, value)

const fill = (page, id) => styleOf(page, `#${id} [data-slot=meter-indicator]`, 'background-color')

describe(`Meter (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every meter named (${colorScheme})`, async () => {
      const m = await mount('meter', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('is a meter named by its label or aria-label, reading its value as text', async () => {
    const m = await mount('meter')
    const tree = await m.page.locator('#wrap').ariaSnapshot()
    assert.match(tree, /- meter "Storage"/)
    assert.match(tree, /- meter "Battery"/)
    assert.match(tree, /- meter "Signal"/)
    const a = await m.page.evaluate(() => {
      const el = document.getElementById('plain')
      return ['role', 'aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-valuetext'].map((n) => el.getAttribute(n))
    })
    assert.deepEqual(a, ['meter', '72', '0', '100', '72%'])
    // 보이는 값은 한 번만 읽힌다: 값 글자는 숨기고 aria-valuetext로 읽는다
    assert.equal(await m.page.getAttribute('#plain [data-slot=meter-value]', 'aria-hidden'), 'true')
    assert.equal(await m.page.textContent('#plain [data-slot=meter-value]'), '72%')
    await m.close()
  })

  it('fills its track as far as the value', async () => {
    const m = await mount('meter')
    const ratio = await m.page.evaluate(() => {
      const w = (s) => document.querySelector(s).getBoundingClientRect().width
      return w('#plain [data-slot=meter-indicator]') / w('#plain [data-slot=meter-track]')
    })
    assert.ok(Math.abs(ratio - 0.72) < 0.02, String(ratio))
    await m.close()
  })

  it('is green in the optimum range, amber one range away and red two away; accent without thresholds', async () => {
    const m = await mount('meter')
    assert.equal(await fill(m.page, 'good'), await colour(m.page, 'var(--tobi-success)'))
    assert.equal(await fill(m.page, 'fair'), await colour(m.page, 'var(--tobi-warning)'))
    assert.equal(await fill(m.page, 'poor'), await colour(m.page, 'var(--tobi-danger)'))
    assert.equal(await fill(m.page, 'plain'), await colour(m.page, 'var(--tobi-accent)'))
    await m.close()
  })

  it('is not a tab stop: it reports, it does not take input', async () => {
    const m = await mount('meter')
    await m.page.keyboard.press('Tab')
    assert.equal(await m.page.evaluate(() => document.activeElement?.id), 'after')
    await m.close()
  })

  for (const dir of ['ltr', 'rtl'])
    it(`fills from the start of the line and puts the label first (${dir})`, async () => {
      const m = await mount('meter', { dir })
      const start = dir === 'ltr' ? 'left' : 'right'
      assert.equal(await sideOf(m.page, '#plain [data-slot=meter-indicator]', '#plain [data-slot=meter-track]'), start)
      assert.equal(await sideOf(m.page, '#plain [data-slot=meter-label]', '#plain [data-slot=meter-value]'), start)
      await m.close()
    })

  it('slides to a new value, but not under reduced motion', async () => {
    const m = await mount('meter')
    assert.notEqual(await styleOf(m.page, '#plain [data-slot=meter-indicator]', 'transition-duration'), '0s')
    await m.close()
    const still = await mount('meter', { reducedMotion: 'reduce' })
    const durations = await styleOf(still.page, '#plain [data-slot=meter-indicator]', 'transition-duration')
    assert.ok(durations.split(',').every((d) => parseFloat(d) === 0), durations)
    await still.close()
  })

  if (ENGINE === 'chromium')
    // 강제 색은 Playwright가 Chromium에서만 흉내 낸다
    it('draws the fill in the highlight colour and outlines the track in forced colours', async () => {
      const m = await mount('meter', { forcedColors: 'active' })
      const highlight = await colour(m.page, 'Highlight')
      assert.equal(await fill(m.page, 'good'), highlight)
      assert.equal(await fill(m.page, 'poor'), highlight)
      assert.notEqual(await styleOf(m.page, '#plain [data-slot=meter-track]', 'border-top-style'), 'none')
      await m.close()
    })
})
