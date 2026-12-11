import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, moving, styleOf } from '../lib/a11y.mjs'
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

const arc = (id) => `#${id} [data-tobi=progress-ring-arc]`
const box = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const centreX = (r) => r.left + r.width / 2
const centreY = (r) => r.top + r.height / 2

describe(`ProgressRing (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every ring named (${colorScheme})`, async () => {
      const m = await mount('progress-ring', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('is a progress bar named by aria-label or its visible label', async () => {
    const m = await mount('progress-ring')
    const tree = await m.page.locator('#wrap').ariaSnapshot()
    assert.match(tree, /- progressbar "Uploading"/)
    assert.match(tree, /- progressbar "Exporting"/)
    assert.match(tree, /- progressbar "Preparing"/)
    const a = await m.page.evaluate(() => {
      const el = document.getElementById('upload')
      return ['aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-valuetext'].map((n) => el.getAttribute(n))
    })
    assert.deepEqual(a, ['40', '0', '100', '40%'])
    // 길이를 모르면 값이 없다: 읽는 프로그램은 바쁘다고만 안다
    assert.equal(await m.page.getAttribute('#busy', 'aria-valuenow'), null)
    await m.close()
  })

  it('draws an arc as long as the value, accent while under way and green when done', async () => {
    const m = await mount('progress-ring')
    assert.equal(parseFloat(await styleOf(m.page, arc('upload'), 'stroke-dasharray')), 40)
    assert.equal(parseFloat(await styleOf(m.page, arc('export'), 'stroke-dasharray')), 75)
    assert.equal(await styleOf(m.page, arc('upload'), 'stroke'), await colour(m.page, 'var(--tobi-accent)'))
    assert.equal(await styleOf(m.page, arc('done'), 'stroke'), await colour(m.page, 'var(--tobi-success)'))
    await m.close()
  })

  it('writes the value in the centre only when asked, and takes its size, 40 pixels by default', async () => {
    const m = await mount('progress-ring')
    assert.equal(await m.page.textContent('#upload [data-slot=progress-value]'), '40%')
    assert.equal(await m.page.$('#done [data-slot=progress-value]'), null)
    const ring = await box(m.page, '#upload svg')
    const text = await box(m.page, '#upload [data-slot=progress-value]')
    assert.ok(Math.abs(centreX(ring) - centreX(text)) < 1.5 && Math.abs(centreY(ring) - centreY(text)) < 1.5, JSON.stringify({ ring, text }))
    assert.equal(Math.round(ring.width), 64)
    assert.equal(Math.round((await box(m.page, '#done svg')).width), 40)
    await m.close()
  })

  it('spins a short arc while the amount is unknown', async () => {
    const m = await mount('progress-ring')
    assert.ok((await moving(m.page, '#busy')) > 0, 'turns')
    assert.equal(await moving(m.page, '#upload'), 0, 'a determinate ring stands still')
    assert.ok(parseFloat(await styleOf(m.page, arc('busy'), 'stroke-dasharray')) < 50)
    assert.notEqual(await styleOf(m.page, arc('upload'), 'transition-duration'), '0s')
    await m.close()
  })

  it('stands still as a faded full ring under reduced motion', async () => {
    const m = await mount('progress-ring', { reducedMotion: 'reduce' })
    assert.equal(await moving(m.page, '#busy'), 0)
    assert.equal(await styleOf(m.page, arc('busy'), 'stroke-dasharray'), 'none')
    assert.ok(parseFloat(await styleOf(m.page, arc('busy'), 'opacity')) < 1)
    const durations = await styleOf(m.page, arc('upload'), 'transition-duration')
    assert.ok(durations.split(',').every((d) => parseFloat(d) === 0), durations)
    await m.close()
  })

  it('is not a tab stop: it reports, it does not take input', async () => {
    const m = await mount('progress-ring')
    await m.page.keyboard.press('Tab')
    assert.equal(await m.page.evaluate(() => document.activeElement?.id), 'after')
    await m.close()
  })

  it('does not mirror the ring right to left, and keeps the value and label centred', async () => {
    const m = await mount('progress-ring', { dir: 'rtl' })
    // 시계처럼 어느 언어에서나 시계 방향으로 찬다
    assert.equal(await styleOf(m.page, '#upload svg', 'transform'), 'none')
    assert.equal(await styleOf(m.page, '#upload svg', 'scale'), 'none')
    const ring = centreX(await box(m.page, '#upload svg'))
    assert.ok(Math.abs(centreX(await box(m.page, '#upload [data-slot=progress-value]')) - ring) < 1.5)
    const small = centreX(await box(m.page, '#export svg'))
    assert.ok(Math.abs(centreX(await box(m.page, '#export [data-slot=progress-label]')) - small) < 1.5)
    await m.close()
  })

  if (ENGINE === 'chromium')
    // 강제 색은 Playwright가 Chromium에서만 흉내 낸다
    it('draws the arc in the highlight colour and the track in grey text in forced colours', async () => {
      const m = await mount('progress-ring', { forcedColors: 'active' })
      const highlight = await colour(m.page, 'Highlight')
      assert.equal(await styleOf(m.page, arc('upload'), 'stroke'), highlight)
      assert.equal(await styleOf(m.page, arc('done'), 'stroke'), highlight)
      assert.equal(await styleOf(m.page, '#upload [data-tobi=progress-ring-track]', 'stroke'), await colour(m.page, 'GrayText'))
      await m.close()
    })
})
