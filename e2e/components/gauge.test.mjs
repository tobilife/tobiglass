import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, styleOf, tabTo } from '../lib/a11y.mjs'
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

const arc = (id) => `#${id} [data-tobi=gauge-arc]`
const stroke = (page, id) => styleOf(page, arc(id), 'stroke')
// 대시 길이(= 퍼센트). 처음 차오르는 애니메이션과 값이 바뀔 때의 전환이 끝난 뒤에 읽는다
const settled = (page) => page.evaluate(() => Promise.allSettled(document.getAnimations().map((a) => a.finished)).then(() => true))
const dash = async (page, id) => parseFloat(await styleOf(page, arc(id), 'stroke-dasharray'))
// 전환이 끝나 대시가 그 값에 닿을 때까지 기다렸다가 읽는다. WebKit은 바뀐 전환을 getAnimations에 늘 내놓지는 않는다
const dashSettles = async (page, id, want) => {
  await page
    .waitForFunction(([s, w]) => parseFloat(getComputedStyle(document.querySelector(s)).strokeDasharray) === w, [arc(id), want], { timeout: 3000 })
    .catch(() => {})
  return dash(page, id)
}
const box = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const centre = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 })

describe(`Gauge (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every gauge named (${colorScheme})`, async () => {
      const m = await mount('gauge', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('is a meter named by its label or aria-label, reading its value as text', async () => {
    const m = await mount('gauge')
    const tree = await m.page.locator('#wrap').ariaSnapshot()
    assert.match(tree, /- meter "CPU"/)
    assert.match(tree, /- meter "Temperature"/)
    const a = await m.page.evaluate(() => {
      const el = document.getElementById('cpu')
      return ['role', 'aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-valuetext'].map((n) => el.getAttribute(n))
    })
    assert.deepEqual(a, ['meter', '40', '0', '100', '40%'])
    await m.close()
  })

  it('draws an arc as long as the value, with the value written in the centre of the dial', async () => {
    const m = await mount('gauge')
    await settled(m.page)
    assert.equal(await dashSettles(m.page, 'cpu', 40), 40)
    assert.equal(await dashSettles(m.page, 'plain', 25), 25)
    assert.equal(await m.page.textContent('#cpu [data-slot=meter-value]'), '40%')
    const dial = centre(await box(m.page, '#cpu svg'))
    const text = centre(await box(m.page, '#cpu [data-slot=meter-value]'))
    assert.ok(Math.abs(dial.x - text.x) < 1.5 && Math.abs(dial.y - text.y) < 1.5, JSON.stringify({ dial, text }))
    await m.close()
  })

  it('takes its size, 120 pixels by default', async () => {
    const m = await mount('gauge')
    assert.equal(Math.round((await box(m.page, '#heat svg')).width), 160)
    assert.equal(Math.round((await box(m.page, '#cpu svg')).width), 120)
    await m.close()
  })

  it('colours the arc by its thresholds: good, warning, danger; accent without thresholds', async () => {
    const m = await mount('gauge')
    assert.equal(await stroke(m.page, 'cpu'), await colour(m.page, 'var(--tobi-success)'))
    assert.equal(await stroke(m.page, 'disk'), await colour(m.page, 'var(--tobi-warning)'))
    assert.equal(await stroke(m.page, 'heat'), await colour(m.page, 'var(--tobi-danger)'))
    assert.equal(await stroke(m.page, 'plain'), await colour(m.page, 'var(--tobi-accent)'))
    await m.close()
  })

  it('follows a new value: the arc, the colour and what screen readers hear', async () => {
    const m = await mount('gauge')
    await tabTo(m.page, '#more')
    for (let i = 0; i < 3; i++) await m.page.keyboard.press('Enter')
    assert.equal(await m.page.getAttribute('#cpu', 'aria-valuenow'), '70')
    assert.equal(await m.page.getAttribute('#cpu', 'aria-valuetext'), '70%')
    assert.equal(await dashSettles(m.page, 'cpu', 70), 70)
    // 색도 .3초 동안 바뀐다: 다 바뀔 때까지 기다린 뒤에 본다
    const warning = await colour(m.page, 'var(--tobi-warning)')
    await m.page.waitForFunction(([s, w]) => getComputedStyle(document.querySelector(s)).stroke === w, [arc('cpu'), warning], { timeout: 3000 }).catch(() => {})
    assert.equal(await stroke(m.page, 'cpu'), warning)
    await m.close()
  })

  it('is not a tab stop: it reports, it does not take input', async () => {
    const m = await mount('gauge')
    await m.page.keyboard.press('Tab')
    assert.equal(await m.page.evaluate(() => document.activeElement?.id), 'more')
    await m.close()
  })

  it('sweeps up on first paint and to each new value', async () => {
    const m = await mount('gauge')
    assert.equal(await styleOf(m.page, arc('cpu'), 'animation-name'), 'tobi-gauge')
    await settled(m.page)
    await m.page.focus('#more')
    await m.page.keyboard.press('Enter')
    // React가 새 값을 그린 뒤에 애니메이션이 시작된다: 기다려서 본다
    await m.page.waitForFunction((s) => document.querySelector(s).getAnimations().some((a) => a.playState === 'running'), arc('cpu'), { timeout: 2000 })
    await m.close()
  })

  it('jumps straight to its value under reduced motion', async () => {
    const m = await mount('gauge', { reducedMotion: 'reduce' })
    assert.equal(await styleOf(m.page, arc('cpu'), 'animation-name'), 'none')
    await m.page.focus('#more')
    await m.page.keyboard.press('Enter')
    const running = await m.page.evaluate((s) => document.querySelector(s).getAnimations().length, arc('cpu'))
    assert.equal(running, 0)
    assert.equal(await dash(m.page, 'cpu'), 50)
    await m.close()
  })

  it('does not mirror the dial right to left, and keeps the value and label centred', async () => {
    const m = await mount('gauge', { dir: 'rtl' })
    // 계기판은 어느 언어에서나 시계 방향으로 찬다
    assert.equal(await styleOf(m.page, '#cpu svg', 'transform'), 'none')
    assert.equal(await styleOf(m.page, '#cpu svg', 'scale'), 'none')
    const dial = centre(await box(m.page, '#cpu svg'))
    assert.ok(Math.abs(centre(await box(m.page, '#cpu [data-slot=meter-value]')).x - dial.x) < 1.5)
    assert.ok(Math.abs(centre(await box(m.page, '#cpu [data-slot=meter-label]')).x - dial.x) < 1.5)
    await m.close()
  })

  if (ENGINE === 'chromium')
    // 강제 색은 Playwright가 Chromium에서만 흉내 낸다
    it('draws the arc in the highlight colour and the track in grey text in forced colours', async () => {
      const m = await mount('gauge', { forcedColors: 'active' })
      const highlight = await colour(m.page, 'Highlight')
      assert.equal(await stroke(m.page, 'cpu'), highlight)
      assert.equal(await stroke(m.page, 'heat'), highlight)
      assert.equal(await styleOf(m.page, '#cpu [data-tobi=gauge-track]', 'stroke'), await colour(m.page, 'GrayText'))
      await m.close()
    })
})
