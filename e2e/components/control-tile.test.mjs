import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const pressed = (page, s, v) => page.waitForFunction(([s, v]) => document.querySelector(s).getAttribute('aria-pressed') === v, [s, v], { timeout: 5000 })
const iconFill = (page, s) => page.evaluate((s) => getComputedStyle(document.querySelector(`${s} [data-slot=control-icon]`)).backgroundColor, s)
const description = (page, s) => page.evaluate((s) => document.getElementById(document.querySelector(s).getAttribute('aria-describedby'))?.textContent ?? null, s)

describe(`ControlTile (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every tile named (${colorScheme})`, async () => {
      const m = await mount('control-tile', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a named group of toggle buttons, each described by its state', async () => {
    const m = await mount('control-tile')
    const tree = await m.page.locator('#center').ariaSnapshot()
    assert.match(tree, /- group "Connectivity"/)
    assert.match(tree, /- button "Wi-Fi" \[pressed\]/)
    assert.match(tree, /- button "Focus"/)
    assert.match(tree, /- button "Airplane mode"/)
    assert.equal(await description(m.page, '.c-wifi'), 'Home')
    assert.equal(await description(m.page, '.c-focus'), null)
    await m.close()
  })

  it('draws one glass panel and keeps the tiles inside it out of glass', async () => {
    const m = await mount('control-tile')
    await m.page.waitForFunction(() => document.querySelector('#center')?.hasAttribute('data-tobiglass'))
    assert.equal(await m.page.locator('#center [data-tobiglass]').count(), 0)
    await m.close()
  })

  it('toggles by pointer and by Space and Enter, and its state follows', async () => {
    const m = await mount('control-tile')
    await m.page.click('.c-wifi')
    await pressed(m.page, '.c-wifi', 'false')
    assert.equal(await description(m.page, '.c-wifi'), 'Off')
    await tabTo(m.page, '.c-focus')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('Space')
    await pressed(m.page, '.c-focus', 'true')
    await m.page.keyboard.press('Enter')
    await pressed(m.page, '.c-focus', 'false')
    await m.close()
  })

  it('fills the icon with colour while on', async () => {
    const m = await mount('control-tile', { reducedMotion: 'reduce' })
    const on = await iconFill(m.page, '.c-bt')
    const off = await iconFill(m.page, '.c-focus')
    assert.notEqual(on, off)
    await m.page.click('.c-focus')
    await pressed(m.page, '.c-focus', 'true')
    assert.equal(await iconFill(m.page, '.c-focus'), on)
    await m.close()
  })

  it('keeps every tile at least 44 points, and a compact tile round', async () => {
    const m = await mount('control-tile')
    for (const s of ['.c-wifi', '.c-bt', '.c-focus', '.c-air']) {
      const r = await rect(m.page, s)
      assert.ok(r.width >= 44 && r.height >= 44, `${s} ${JSON.stringify(r)}`)
    }
    const air = await rect(m.page, '.c-air')
    assert.ok(Math.abs(air.width - air.height) < 1, 'compact tile is a circle')
    await m.close()
  })

  it('reflows to one tile a row on a 320 pixel screen without overflow', async () => {
    const m = await mount('control-tile', { viewport: { width: 320, height: 720 } })
    await m.page.evaluate(() => (document.querySelector('#center').style.width = '100%'))
    const [a, b] = [await rect(m.page, '.c-wifi'), await rect(m.page, '.c-bt')]
    assert.ok(b.top >= a.bottom - 1, 'stacked')
    const overflow = await m.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    assert.ok(overflow <= 0, `overflow ${overflow}`)
    await m.close()
  })

  it('stops the colour fade under reduced motion', async () => {
    const still = /^0s(, 0s)*$/
    const duration = (page) => page.evaluate(() => getComputedStyle(document.querySelector('.c-wifi [data-slot=control-icon]')).transitionDuration)
    const m = await mount('control-tile', { reducedMotion: 'reduce' })
    assert.match(await duration(m.page), still)
    await m.close()
    const n = await mount('control-tile', { reducedMotion: 'no-preference' })
    assert.doesNotMatch(await duration(n.page), still)
    await n.close()
  })

  if (ENGINE === 'chromium')
    it('marks an on tile with the system highlight in forced colours', async () => {
      const m = await mount('control-tile', { forcedColors: 'active' })
      const [on, off, highlight] = await m.page.evaluate(() => {
        const probe = document.createElement('span')
        probe.style.backgroundColor = 'Highlight'
        document.body.append(probe)
        const fill = (s) => getComputedStyle(document.querySelector(`${s} [data-slot=control-icon]`)).backgroundColor
        return [fill('.c-bt'), fill('.c-focus'), getComputedStyle(probe).backgroundColor]
      })
      assert.equal(on, highlight)
      assert.notEqual(off, highlight)
      await m.close()
    })
})
