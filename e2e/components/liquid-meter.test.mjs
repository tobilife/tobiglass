import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const surface = (page, s) => page.getAttribute(`${s} [data-slot=liquid-vessel] path`, 'd')
/** 수면 경로의 첫 높이 (0 위, 100 아래) */
const height = (d) => parseFloat(d.slice(1).split(/[ C]/)[1])
/** 두 번 잰 수면이 같을 때까지: 출렁임이 멈췄다 */
const settled = (page, s) =>
  page.waitForFunction(
    async (s) => {
      const read = () => document.querySelector(`${s} [data-slot=liquid-vessel] path`).getAttribute('d')
      const a = read()
      await new Promise((r) => setTimeout(r, 120))
      return a === read()
    },
    s,
    { timeout: 8000, polling: 200 },
  )

describe(`LiquidMeter (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly, named (${colorScheme})`, async () => {
      const m = await mount('liquid-meter', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a named meter with its value', async () => {
    const m = await mount('liquid-meter')
    assert.match(await m.page.locator('#tank').ariaSnapshot(), /- meter "Rain tank"/)
    assert.equal(await m.page.getAttribute('#tank', 'aria-valuenow'), '40')
    assert.equal(await m.page.textContent('#tank [data-slot=meter-value]'), '40%')
    assert.equal(await m.page.textContent('#porthole [data-slot=meter-value]'), '1,200 L')
    assert.equal(await m.page.getAttribute('#tank [data-slot=liquid-vessel]', 'aria-hidden'), 'true')
    await m.close()
  })

  it('fills the vessel to the value', async () => {
    const m = await mount('liquid-meter')
    assert.equal(height(await surface(m.page, '#tank')), 60)
    assert.equal(height(await surface(m.page, '#porthole')), 40)
    await m.close()
  })

  it('sloshes to a new level and then lies still', async () => {
    const m = await mount('liquid-meter')
    await m.page.click('#fill')
    await m.page.waitForFunction(() => document.querySelector('#tank').getAttribute('aria-valuenow') === '85')
    // 바로는 아직 옛 수준 근처에서 움직이는 중이다
    await m.page.waitForTimeout(50)
    const moving = await surface(m.page, '#tank')
    assert.notEqual(moving, 'M0 15.00C35 15.00 65 15.00 100 15.00V100H0Z')
    // 멈춘 수면은 평평하게 새 수준에 눕는다 (WebKit·Firefox 의 프레임 간격이 들쭉날쭉해 두 번 재기보다 끝 모양을 기다린다)
    await m.page.waitForFunction(() => document.querySelector('#tank [data-slot=liquid-vessel] path').getAttribute('d') === 'M0 15.00C35 15.00 65 15.00 100 15.00V100H0Z', null, { timeout: 8000 })
    await settled(m.page, '#tank')
    assert.equal(await m.page.evaluate(() => document.getAnimations().length), 0, 'no animation keeps running')
    await m.close()
  })

  it('moves straight to the new level under reduced motion', async () => {
    const m = await mount('liquid-meter', { reducedMotion: 'reduce' })
    await m.page.click('#drain')
    await m.page.waitForFunction(() => document.querySelector('#tank [data-slot=liquid-vessel] path').getAttribute('d') === 'M0 90.00C35 90.00 65 90.00 100 90.00V100H0Z', null, { timeout: 2000 })
    await m.close()
  })

  it('changes its tone with the thresholds, like <meter>', async () => {
    const m = await mount('liquid-meter', { reducedMotion: 'reduce' })
    assert.equal(await m.page.getAttribute('#tank', 'data-tone'), 'success')
    await m.page.click('#drain')
    await m.page.waitForFunction(() => document.querySelector('#tank').getAttribute('data-tone') === 'warning')
    const colour = (s) => m.page.evaluate((s) => getComputedStyle(document.querySelector(`${s} [data-slot=liquid-vessel] path`)).fill, s)
    assert.notEqual(await colour('#tank'), await colour('#porthole'))
    await m.close()
  })

  it('draws a round porthole', async () => {
    const m = await mount('liquid-meter')
    const r = await m.page.evaluate(() => document.querySelector('#porthole [data-slot=liquid-vessel]').getBoundingClientRect().toJSON())
    assert.ok(Math.abs(r.width - r.height) < 1)
    assert.equal(await m.page.evaluate(() => getComputedStyle(document.querySelector('#porthole [data-slot=liquid-vessel]')).borderTopLeftRadius), '50%')
    await m.close()
  })

  if (ENGINE === 'chromium')
    it('fills with the system highlight in forced colours', async () => {
      const m = await mount('liquid-meter', { forcedColors: 'active' })
      const [paint, highlight] = await m.page.evaluate(() => {
        const probe = document.createElement('span')
        probe.style.color = 'Highlight'
        document.body.append(probe)
        return [getComputedStyle(document.querySelector('#tank [data-slot=liquid-vessel] path')).fill, getComputedStyle(probe).color]
      })
      assert.equal(paint, highlight)
      await m.close()
    })
})
