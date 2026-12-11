import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
/** 손잡이 값이 `n`이 될 때까지 기다린다 */
const valueIs = (page, s, n) => page.waitForFunction(([s, n]) => document.querySelector(s)?.getAttribute('aria-valuenow') === n, [s, String(n)], { timeout: 5000 })
const pseudo = (page, s, which, property) => page.evaluate(([s, w, p]) => getComputedStyle(document.querySelector(s), w).getPropertyValue(p), [s, which, property])
const colour = (page, value) =>
  page.evaluate((v) => {
    const probe = document.createElement('i')
    probe.style.color = v
    document.getElementById('root').append(probe)
    const c = getComputedStyle(probe).color
    probe.remove()
    return c
  }, value)

describe(`SplitView (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every handle named (${colorScheme})`, async () => {
      const m = await mount('split-view', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('has a named, focusable separator with its value, bounds and panel', async () => {
    const m = await mount('split-view')
    await valueIs(m.page, '#hh', 30)
    const a = await m.page.evaluate(() => Object.fromEntries([...document.querySelector('#hh').attributes].map((x) => [x.name, x.value])))
    assert.equal(a.role, 'separator')
    assert.equal(a['aria-label'], 'Resize sidebar')
    assert.equal(a['aria-orientation'], 'vertical')
    assert.equal(a['aria-valuemin'], '20')
    assert.equal(a['aria-valuemax'], '60')
    assert.equal(a['aria-controls'], 'side')
    assert.equal(a.tabindex, '0')
    assert.match(await m.page.locator('#h').ariaSnapshot(), /- separator "Resize sidebar"/)
    assert.equal(await m.page.getAttribute('#vh', 'aria-label'), 'Resize')
    await m.close()
  })

  it('resizes with arrows, Shift, Home and End, with a visible focus ring', async () => {
    const m = await mount('split-view')
    await valueIs(m.page, '#hh', 30)
    await tabTo(m.page, '#hh')
    assert.ok(await hasFocusRing(m.page))
    const before = (await rect(m.page, '#side')).width
    await m.page.keyboard.press('ArrowRight')
    await valueIs(m.page, '#hh', 31)
    assert.ok((await rect(m.page, '#side')).width > before, 'panel grew')
    await m.page.keyboard.press('Shift+ArrowRight')
    await valueIs(m.page, '#hh', 41)
    await m.page.keyboard.press('ArrowLeft')
    await valueIs(m.page, '#hh', 40)
    await m.page.waitForFunction(() => document.querySelector('#layout').textContent === '40,60', null, { timeout: 5000 })
    await m.page.keyboard.press('End')
    await valueIs(m.page, '#hh', 60)
    await m.page.keyboard.press('Home')
    await valueIs(m.page, '#hh', 20)
    await m.close()
  })

  it('stacks vertically and moves with up and down only', async () => {
    const m = await mount('split-view')
    await valueIs(m.page, '#vh', 50)
    assert.equal(await m.page.getAttribute('#vh', 'aria-orientation'), 'horizontal')
    const top = await rect(m.page, '#top')
    const bottom = await rect(m.page, '#bottom')
    assert.ok(bottom.top >= top.bottom - 1, 'stacked')
    await tabTo(m.page, '#vh')
    await m.page.keyboard.press('ArrowDown')
    await valueIs(m.page, '#vh', 51)
    await m.page.keyboard.press('ArrowRight')
    await m.page.waitForTimeout(100)
    assert.equal(await m.page.getAttribute('#vh', 'aria-valuenow'), '51')
    await m.page.keyboard.press('ArrowUp')
    await valueIs(m.page, '#vh', 50)
    await m.close()
  })

  it('drags from anywhere in its grab area around a thin line, and leaves presses beside it to the panels', async () => {
    const m = await mount('split-view')
    await valueIs(m.page, '#hh', 30)
    const h = await rect(m.page, '#hh')
    // 마우스(가는 포인터)에서는 12px 띠: 옆 판의 스크롤 막대를 덮지 않는다. 손가락에서는 44pt (단위 테스트)
    assert.ok(h.width >= 12 && h.width < 20, `grab area (${h.width})`)
    const line = Number.parseFloat(await pseudo(m.page, '#hh', '::before', 'width'))
    assert.ok(line <= 2, `thin line (${line})`)
    const y = h.top + h.height / 2
    const drag = async (x) => {
      const before = (await rect(m.page, '#side')).width
      await m.page.mouse.move(x, y)
      await m.page.mouse.down()
      await m.page.mouse.move(x + 48, y, { steps: 6 })
      await m.page.mouse.up()
      return [before, (await rect(m.page, '#side')).width]
    }
    // 선에서 5px 떨어진 곳을 잡아도 끌린다
    const [before, after] = await drag(h.left + h.width / 2 + 5)
    assert.ok(after - before > 40 && after - before < 56, `moved with the pointer (${before} → ${after})`)
    // 띠 밖 12px은 판의 것이다
    const moved = await rect(m.page, '#hh')
    const [still, same] = await drag(moved.left + moved.width / 2 + 12)
    assert.ok(Math.abs(same - still) < 1, `a press beside the handle left the panels alone (${still} → ${same})`)
    await m.close()
  })

  it('runs right to left: the first panel on the right, ArrowLeft growing it', async () => {
    for (const [dir, side, grow] of [
      ['ltr', 'left', 'ArrowRight'],
      ['rtl', 'right', 'ArrowLeft'],
    ]) {
      const m = await mount('split-view', { dir })
      await valueIs(m.page, '#hh', 30)
      assert.equal(await sideOf(m.page, '#side', '#main'), side, dir)
      await tabTo(m.page, '#hh')
      await m.page.keyboard.press(grow)
      await valueIs(m.page, '#hh', 31)
      await m.close()
    }
  })

  it('swells the grip on hover, but not under reduced motion', async () => {
    const m = await mount('split-view')
    assert.ok((await pseudo(m.page, '#hh', '::after', 'transition-duration')).split(',').some((d) => parseFloat(d) > 0))
    await m.close()
    const still = await mount('split-view', { reducedMotion: 'reduce' })
    const durations = await pseudo(still.page, '#hh', '::after', 'transition-duration')
    assert.ok(durations.split(',').every((d) => parseFloat(d) === 0), durations)
    await still.close()
  })

  if (ENGINE === 'chromium')
    // 강제 색은 Playwright가 Chromium에서만 흉내 낸다
    it('draws the line and grip in the text colour in forced colours', async () => {
      const m = await mount('split-view', { forcedColors: 'active' })
      const text = await colour(m.page, 'CanvasText')
      assert.equal(await pseudo(m.page, '#hh', '::before', 'background-color'), text)
      assert.equal(await pseudo(m.page, '#hh', '::after', 'background-color'), text)
      await m.close()
    })
})
