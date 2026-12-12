import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, sideOf, styleOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const MIN = '#price input[aria-label="Minimum"]'
const MAX = '#price input[aria-label="Maximum"]'
const thumb = (n) => `#price [data-slot=slider-thumb][data-index="${n - 1}"]`
const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const form = (page) => page.evaluate(() => Object.fromEntries([...new FormData(document.querySelector('#f'))].map(([k, v]) => [k, String(v)])))
/** 출력이 `text`가 될 때까지 기다린다 (React가 다시 그린 뒤) */
const shows = (page, text) => page.waitForFunction((t) => document.querySelector('#value')?.textContent === t, text, { timeout: 5000 })

describe(`RangeSlider (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every thumb named (${colorScheme})`, async () => {
      const m = await mount('range-slider', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a named group of two named sliders', async () => {
    const m = await mount('range-slider')
    const tree = await m.page.locator('#price').ariaSnapshot()
    assert.match(tree, /- group "Price"[\s\S]*- slider "Minimum"[\s\S]*- slider "Maximum"/)
    assert.equal(await m.page.inputValue(MIN), '100')
    assert.equal(await m.page.inputValue(MAX), '400')
    await m.close()
  })

  it('moves each thumb with the keys, never closer than the minimum distance, with a focus ring on the thumb', async () => {
    const m = await mount('range-slider')
    const { page } = m
    await tabTo(page, MIN)
    assert.equal(await styleOf(page, thumb(1), 'outline-style'), 'solid')
    assert.equal(await styleOf(page, thumb(2), 'outline-style'), 'none')
    await page.keyboard.press('ArrowRight')
    await shows(page, '110–400')
    // End는 다른 손잡이보다 5걸음(50) 아래에서 멈춘다
    await page.keyboard.press('End')
    await shows(page, '350–400')
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Maximum')
    assert.equal(await styleOf(page, thumb(2), 'outline-style'), 'solid')
    await page.keyboard.press('End')
    await shows(page, '350–500')
    // Home은 다른 손잡이보다 5걸음 위에서 멈춘다
    await page.keyboard.press('Home')
    await shows(page, '350–400')
    await page.keyboard.press('PageUp')
    await shows(page, '350–500')
    await m.close()
  })

  it('submits both values together under its name and each under its own', async () => {
    const m = await mount('range-slider')
    const { page } = m
    assert.deepEqual(await form(page), { price: '100/400', min_price: '100', max_price: '400' })
    await tabTo(page, MAX)
    await page.keyboard.press('ArrowLeft')
    await shows(page, '100–390')
    assert.deepEqual(await form(page), { price: '100/390', min_price: '100', max_price: '390' })
    await m.close()
  })

  it('moves the nearest thumb to a press on the track, with 44 point thumbs', async () => {
    const m = await mount('range-slider')
    const { page } = m
    for (const n of [1, 2]) {
      const b = await rect(page, thumb(n))
      // 손잡이 가운데에서 위아래로 20px 떨어진 곳도 손잡이다
      const hit = await page.evaluate(
        ([s, x, y]) => [document.elementFromPoint(x, y - 20), document.elementFromPoint(x, y + 20)].every((el) => !!el && document.querySelector(s).contains(el)),
        [thumb(n), b.left + b.width / 2, b.top + b.height / 2],
      )
      assert.ok(hit, `thumb ${n} hit area`)
    }
    const control = await rect(page, '#price [data-slot=slider-control]')
    await page.mouse.click(control.left + control.width * 0.96, control.top + control.height / 2)
    await page.waitForFunction(() => /^100–4[89]0$/.test(document.querySelector('#value')?.textContent ?? ''), null, { timeout: 5000 })
    await m.close()
  })

  it('ignores keys and presses when disabled and submits nothing', async () => {
    const m = await mount('range-slider')
    const { page } = m
    assert.ok(await page.locator('#off input[aria-label="Minimum"]').isDisabled())
    const control = await rect(page, '#off [data-slot=slider-control]')
    await page.mouse.click(control.left + control.width * 0.95, control.top + control.height / 2)
    assert.equal(await page.inputValue('#off input[aria-label="Maximum"]'), '60')
    assert.equal((await form(page)).locked, undefined)
    await m.close()
  })

  it('runs right to left: the minimum thumb on the right, arrows following reading order', async () => {
    for (const [dir, side, more] of [
      ['ltr', 'left', 'ArrowRight'],
      ['rtl', 'right', 'ArrowLeft'],
    ]) {
      const m = await mount('range-slider', { dir })
      assert.equal(await sideOf(m.page, thumb(1), thumb(2)), side, dir)
      await tabTo(m.page, MIN)
      await m.page.keyboard.press(more)
      await shows(m.page, '110–400')
      await m.close()
    }
  })

  it('stops the thumb transition under reduced motion', async () => {
    const still = /^0s(, 0s)*$/
    const m = await mount('range-slider', { reducedMotion: 'reduce' })
    assert.match(await styleOf(m.page, thumb(1), 'transition-duration'), still)
    await m.close()
    const n = await mount('range-slider', { reducedMotion: 'no-preference' })
    assert.doesNotMatch(await styleOf(n.page, thumb(1), 'transition-duration'), still)
    await n.close()
  })

  if (ENGINE === 'chromium')
    it('paints the fill and thumbs in system colours in forced colours', async () => {
      const m = await mount('range-slider', { forcedColors: 'active' })
      const seen = await m.page.evaluate((s) => {
        const probe = document.createElement('span')
        document.body.append(probe)
        const system = (c) => ((probe.style.color = c), getComputedStyle(probe).color)
        return {
          fill: getComputedStyle(document.querySelector('#price [data-slot=slider-indicator]')).backgroundColor,
          thumb: getComputedStyle(document.querySelector(s)).backgroundColor,
          highlight: system('Highlight'),
          text: system('CanvasText'),
        }
      }, thumb(1))
      assert.equal(seen.fill, seen.highlight)
      assert.equal(seen.thumb, seen.text)
      await m.close()
    })
})
