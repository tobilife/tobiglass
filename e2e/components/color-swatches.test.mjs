import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const swatch = (id, name) => `#${id} [role=radio][aria-label="${name}"]`
const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const focused = (page) => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '')
const sent = (page) => page.evaluate(() => new FormData(document.querySelector('#f')).get('accent'))
/** 출력이 `text`가 될 때까지 기다린다 (React가 다시 그린 뒤) */
const shows = (page, text) => page.waitForFunction((t) => document.querySelector('#value')?.textContent === t, text, { timeout: 5000 })
/** 체크 표시의 불투명도가 `value`가 될 때까지 기다린다: 전환이 끝난 뒤에 읽는다 */
const checkOpacity = (page, s, value) => page.waitForFunction(([s, v]) => getComputedStyle(document.querySelector(`${s} > svg`)).opacity === v, [s, value], { timeout: 5000 })

describe(`ColorSwatches (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every swatch named (${colorScheme})`, async () => {
      const m = await mount('color-swatches', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a named radio group of swatches named by colour', async () => {
    const m = await mount('color-swatches')
    const tree = await m.page.locator('#accent').ariaSnapshot()
    assert.match(tree, /- radiogroup "Accent colour"/)
    assert.match(tree, /- radio "Red"/)
    assert.match(tree, /- radio "Green" \[checked\]/)
    assert.doesNotMatch(tree, /- radio "Blue" \[checked\]/)
    await m.close()
  })

  it('takes one tab stop on the checked swatch, checks with the arrow keys and shows a focus ring', async () => {
    const m = await mount('color-swatches')
    const { page } = m
    await tabTo(page, '#accent [role=radio]')
    assert.equal(await focused(page), 'Green')
    assert.ok(await hasFocusRing(page))
    await page.keyboard.press('ArrowRight')
    await shows(page, 'blue')
    assert.equal(await focused(page), 'Blue')
    assert.equal(await sent(page), 'blue')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await shows(page, 'red')
    assert.equal(await sent(page), 'red')
    // 처음에서 왼쪽으로 가면 끝으로 돈다
    await page.keyboard.press('ArrowLeft')
    await shows(page, 'purple')
    // 탭 자리는 하나: Tab 한 번이면 묶음을 떠나 다음 조작 요소로 간다
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'save')
    await m.close()
  })

  it('picks a swatch by pointer on a 44 point target', async () => {
    const m = await mount('color-swatches')
    const b = await rect(m.page, swatch('accent', 'Purple'))
    assert.ok(b.width >= 44 && b.height >= 44, JSON.stringify(b))
    await m.page.mouse.click(b.left + b.width / 2, b.top + b.height / 2)
    await shows(m.page, 'purple')
    assert.equal(await sent(m.page), 'purple')
    assert.match(await m.page.locator('#accent').ariaSnapshot(), /- radio "Purple" \[checked\]/)
    await m.close()
  })

  it('shows the check mark on the checked swatch only, and moves it with the value', async () => {
    const m = await mount('color-swatches')
    await checkOpacity(m.page, swatch('accent', 'Green'), '1')
    await checkOpacity(m.page, swatch('accent', 'Blue'), '0')
    await m.page.click(swatch('accent', 'Blue'))
    await checkOpacity(m.page, swatch('accent', 'Blue'), '1')
    await checkOpacity(m.page, swatch('accent', 'Green'), '0')
    // 칩은 제 색으로 칠해진다
    const chip = await m.page.evaluate((s) => getComputedStyle(document.querySelector(`${s} .chip`)).backgroundColor, swatch('accent', 'Blue'))
    assert.equal(chip, 'rgb(59, 130, 246)')
    await m.close()
  })

  it('ignores presses and keys when disabled', async () => {
    const m = await mount('color-swatches')
    const b = await rect(m.page, swatch('off', 'Blue'))
    await m.page.mouse.click(b.left + b.width / 2, b.top + b.height / 2)
    assert.match(await m.page.locator('#off').ariaSnapshot(), /- radio "Red" \[checked\]/)
    const focusable = await m.page.evaluate(() => [...document.querySelectorAll('#off [role=radio]')].filter((r) => r.tabIndex >= 0).length)
    assert.equal(focusable, 0)
    await m.close()
  })

  it('runs right to left: the first swatch on the right, arrows following reading order', async () => {
    for (const [dir, side, next] of [
      ['ltr', 'left', 'ArrowRight'],
      ['rtl', 'right', 'ArrowLeft'],
    ]) {
      const m = await mount('color-swatches', { dir })
      assert.equal(await sideOf(m.page, swatch('accent', 'Red'), swatch('accent', 'Purple')), side, dir)
      await tabTo(m.page, '#accent [role=radio]')
      await m.page.keyboard.press(next)
      await shows(m.page, 'blue')
      await m.close()
    }
  })

  it('stops its transitions under reduced motion', async () => {
    const still = /^0s(, 0s)*$/
    const duration = (page) => page.evaluate((s) => getComputedStyle(document.querySelector(`${s} > svg`)).transitionDuration, swatch('accent', 'Green'))
    const m = await mount('color-swatches', { reducedMotion: 'reduce' })
    assert.match(await duration(m.page), still)
    await m.close()
    const n = await mount('color-swatches', { reducedMotion: 'no-preference' })
    assert.doesNotMatch(await duration(n.page), still)
    await n.close()
  })

  if (ENGINE === 'chromium')
    it('keeps the colours and marks the checked swatch with a system outline and check in forced colours', async () => {
      const m = await mount('color-swatches', { forcedColors: 'active' })
      const s = swatch('accent', 'Green')
      const seen = await m.page.evaluate((s) => {
        const probe = document.createElement('span')
        document.body.append(probe)
        const system = (c) => ((probe.style.color = c), getComputedStyle(probe).color)
        const item = getComputedStyle(document.querySelector(s))
        const other = getComputedStyle(document.querySelector('#accent [role=radio][aria-label="Red"]'))
        return {
          chip: getComputedStyle(document.querySelector(`${s} .chip`)).backgroundColor,
          outline: [item.outlineStyle, item.outlineColor],
          otherOutline: other.outlineStyle,
          check: getComputedStyle(document.querySelector(`${s} svg path + path`)).stroke,
          highlight: system('Highlight'),
          text: system('CanvasText'),
        }
      }, s)
      assert.equal(seen.chip, 'rgb(34, 197, 94)')
      assert.deepEqual(seen.outline, ['solid', seen.highlight])
      assert.equal(seen.otherOutline, 'none')
      assert.equal(seen.check, seen.text)
      await m.close()
    })
})
