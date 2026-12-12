import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, styleOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const AREA = '#brand [role=slider][aria-label="Saturation and brightness"]'
const HUE = '#brand [role=slider][aria-label="Hue"]'
const ALPHA = '#brand [role=slider][aria-label="Alpha"]'
const INPUT = '#brand [data-tobi=color-picker-input]'
const HUE_TRACK = '#brand [data-slot=color-picker-slider][data-channel=hue]'
const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const attr = (page, s, name) => page.getAttribute(s, name)
/** 속성이 `value`(문자열이나 정규식)가 될 때까지 기다린다 */
const until = (page, s, name, value) =>
  page.waitForFunction(
    ([s, n, v, re]) => {
      const got = document.querySelector(s)?.getAttribute(n) ?? ''
      return re ? new RegExp(v).test(got) : got === v
    },
    [s, name, value instanceof RegExp ? value.source : value, value instanceof RegExp],
    { timeout: 5000 },
  )
const shows = (page, text) => page.waitForFunction((t) => document.querySelector('#value')?.textContent === t, text, { timeout: 5000 })
const sent = (page) => page.evaluate(() => Object.fromEntries([...new FormData(document.querySelector('#f'))].map(([k, v]) => [k, String(v)])))

describe(`ColorPicker (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every part named (${colorScheme})`, async () => {
      const m = await mount('color-picker', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a named group of named sliders, a colour field, an image of the colour and presets', async () => {
    const m = await mount('color-picker')
    const tree = await m.page.locator('#brand').ariaSnapshot()
    assert.match(tree, /- group "Brand color"/)
    assert.match(tree, /- slider "Saturation and brightness"/)
    assert.match(tree, /- slider "Hue"/)
    assert.match(tree, /- slider "Alpha"/)
    assert.match(tree, /- textbox "Color value"/)
    assert.match(tree, /- img "[a-z ]+"/)
    assert.match(tree, /- listbox "Presets"[\s\S]*- option "vivid red"/)
    assert.doesNotMatch(await m.page.locator('#off').ariaSnapshot(), /Alpha/)
    await m.close()
  })

  it('moves the area thumb and the sliders with the keys, with a focus ring on each thumb', async () => {
    const m = await mount('color-picker')
    const { page } = m
    await tabTo(page, AREA)
    assert.ok(await hasFocusRing(page))
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowLeft')
    await until(page, AREA, 'aria-valuetext', 'Saturation 75%, Brightness 97%')
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Hue')
    assert.ok(await hasFocusRing(page))
    const before = await attr(page, HUE, 'aria-valuenow')
    await page.keyboard.press('ArrowRight')
    await until(page, HUE, 'aria-valuenow', String(Math.round(Number(before)) + 1))
    await page.keyboard.press('Shift+ArrowLeft')
    await until(page, HUE, 'aria-valuenow', String(Math.round(Number(before)) - 9))
    await page.keyboard.press('Tab')
    await page.keyboard.press('Home')
    await until(page, ALPHA, 'aria-valuetext', '0%')
    // 알파 0은 16진수 끝의 00이다
    await page.waitForFunction((s) => /^#[0-9a-f]{6}00$/.test(document.querySelector(s).value), INPUT, { timeout: 5000 })
    await m.close()
  })

  it('reads any CSS colour typed into the field, and puts back text that is not one', async () => {
    const m = await mount('color-picker')
    const { page } = m
    await page.fill(INPUT, 'rebeccapurple')
    await page.press(INPUT, 'Enter')
    await shows(page, '#663399')
    assert.equal(await page.inputValue(INPUT), '#663399')
    assert.equal((await sent(page)).brand, '#663399')
    await page.fill(INPUT, 'not a color')
    await page.press(INPUT, 'Tab')
    await page.waitForFunction((s) => document.querySelector(s).value === '#663399', INPUT, { timeout: 5000 })
    await m.close()
  })

  it('picks by pointer on the area and the hue track, and the thumbs keep a 44 point target', async () => {
    const m = await mount('color-picker')
    const { page } = m
    const area = await rect(page, '#brand [data-slot=color-picker-area]')
    // 둥근 모서리(12px) 안쪽: 왼쪽 위에 가깝게
    await page.mouse.click(area.left + 4, area.top + 6)
    await until(page, AREA, 'aria-valuetext', /^Saturation [0-2]%, Brightness 9[5-7]%$/)
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Saturation and brightness')
    const track = await rect(page, HUE_TRACK)
    await page.mouse.click(track.left + track.width / 4, track.top + track.height / 2)
    await until(page, HUE, 'aria-valuenow', /^(8[5-9]|9[0-5])(\.\d+)?$/)
    for (const s of [AREA, HUE]) {
      const b = await rect(page, s)
      const hit = await page.evaluate(
        ([s, x, y]) => [document.elementFromPoint(x, y - 20), document.elementFromPoint(x, y + 20)].every((el) => !!el && document.querySelector(s).contains(el)),
        [s, b.left + b.width / 2, b.top + b.height / 2],
      )
      assert.ok(hit, `${s} hit area`)
    }
    await m.close()
  })

  it('picks a preset with the arrow keys and Enter', async () => {
    const m = await mount('color-picker')
    const { page } = m
    await tabTo(page, '#brand [role=option]')
    assert.ok(await hasFocusRing(page))
    await page.keyboard.press('ArrowRight')
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'green')
    await page.keyboard.press('Enter')
    await shows(page, '#22c55e')
    assert.equal(await attr(page, '#brand [role=option][aria-label="green"]', 'aria-selected'), 'true')
    await m.close()
  })

  it('shows the eye dropper only where the browser has one', async () => {
    const m = await mount('color-picker')
    const has = await m.page.evaluate(() => 'EyeDropper' in window)
    // 붙은 뒤에 UI SDK가 data-unsupported를 단다
    await m.page.waitForFunction((has) => has || document.querySelector('#brand [data-slot=color-picker-eye-dropper]').hasAttribute('data-unsupported'), has, { timeout: 5000 })
    assert.equal(await m.page.locator('#brand [data-slot=color-picker-eye-dropper]').isVisible(), has)
    if (has) assert.match(await m.page.locator('#brand').ariaSnapshot(), /- button "Pick from screen"/)
    await m.close()
  })

  it('submits the value under its name, and nothing when disabled, where nothing moves', async () => {
    const m = await mount('color-picker')
    const { page } = m
    assert.deepEqual(await sent(page), { brand: '#3b82f6' })
    assert.equal(await attr(page, '#off [role=slider][aria-label="Hue"]', 'tabindex'), '-1')
    const area = await rect(page, '#off [data-slot=color-picker-area]')
    await page.mouse.click(area.left + 4, area.top + 6)
    assert.equal(await page.inputValue('#off [data-tobi=color-picker-input]'), '#22c55e')
    await m.close()
  })

  it('runs right to left: the hue track and its keys follow reading order', async () => {
    for (const dir of ['ltr', 'rtl']) {
      const m = await mount('color-picker', { dir })
      const { page } = m
      const track = await rect(page, HUE_TRACK)
      const knob = await rect(page, HUE)
      const share = Number(await attr(page, HUE, 'aria-valuenow')) / 360
      const centre = knob.left + knob.width / 2
      // 손잡이 가운데가 값의 자리에 있다: 왼쪽에서 재거나(ltr) 오른쪽에서 잰다(rtl)
      const expected = dir === 'ltr' ? track.left + share * track.width : track.right - share * track.width
      assert.ok(Math.abs(centre - expected) < 3, `${dir}: ${centre} vs ${expected}`)
      const before = Math.round(Number(await attr(page, HUE, 'aria-valuenow')))
      await page.focus(HUE)
      await page.keyboard.press(dir === 'ltr' ? 'ArrowRight' : 'ArrowLeft')
      await until(page, HUE, 'aria-valuenow', String(before + 1))
      await m.close()
    }
  })

  it('stops the field transition under reduced motion', async () => {
    const still = /^0s(, 0s)*$/
    const m = await mount('color-picker', { reducedMotion: 'reduce' })
    assert.match(await styleOf(m.page, INPUT, 'transition-duration'), still)
    await m.close()
    const n = await mount('color-picker', { reducedMotion: 'no-preference' })
    assert.doesNotMatch(await styleOf(n.page, INPUT, 'transition-duration'), still)
    await n.close()
  })

  if (ENGINE === 'chromium')
    it('keeps the colours and draws focus in a system colour in forced colours', async () => {
      const m = await mount('color-picker', { forcedColors: 'active' })
      const { page } = m
      for (const s of ['#brand [data-slot=color-picker-area]', HUE_TRACK, HUE]) assert.equal(await styleOf(page, s, 'forced-color-adjust'), 'none', s)
      await tabTo(page, HUE)
      const [outline, highlight] = await page.evaluate((s) => {
        const probe = document.createElement('span')
        probe.style.color = 'Highlight'
        document.body.append(probe)
        return [getComputedStyle(document.querySelector(s)).outlineColor, getComputedStyle(probe).color]
      }, HUE)
      assert.equal(outline, highlight)
      await m.close()
    })
})
