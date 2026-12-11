import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const focusOn = (page, s) => page.waitForFunction((s) => document.activeElement?.matches(s) ?? false, s, { timeout: 5000 })
const opened = (page, s) => page.waitForFunction((s) => {
  const el = document.querySelector(s)
  // 열리는 동안 판은 .88배로 작다: 줄어든 모습을 재지 않도록 움직임이 끝날 때까지 기다린다
  return !!el && el.checkVisibility() && !el.hasAttribute('data-ending-style') && document.getAnimations().every((a) => a.playState !== 'running')
}, s, { timeout: 5000 })
const closed = (page, s) => page.waitForFunction((s) => {
  const el = document.querySelector(s)
  return !el || !el.checkVisibility()
}, s, { timeout: 5000 })
const expanded = (page, s) => page.getAttribute(s, 'aria-expanded')
const bg = (page, s) => page.evaluate((s) => getComputedStyle(document.querySelector(s)).backgroundColor, s)

describe(`NavigationMenu (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with the landmark and every link named (${colorScheme})`, async () => {
      const m = await mount('navigation-menu', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a named navigation landmark with a list of disclosure buttons and links', async () => {
    const m = await mount('navigation-menu')
    const tree = await m.page.locator('#root').ariaSnapshot()
    assert.match(tree, /- navigation "Main":[\s\S]*- list:[\s\S]*- listitem:[\s\S]*- button "Products"[\s\S]*- button "Docs"[\s\S]*- link "Pricing"/)
    assert.equal(await expanded(m.page, '.n-products'), 'false')
    await m.close()
  })

  it('marks the current page with aria-current and a stronger fill', async () => {
    const m = await mount('navigation-menu')
    assert.equal(await m.page.getAttribute('.n-pricing', 'aria-current'), 'page')
    assert.equal(await m.page.getAttribute('.n-docs', 'aria-current'), null)
    assert.notEqual(await bg(m.page, '.n-pricing'), await bg(m.page, '.n-docs'))
    assert.notEqual(await bg(m.page, '.n-pricing'), 'rgba(0, 0, 0, 0)')
    await m.close()
  })

  it('draws the top row and its panels in glass', async () => {
    const m = await mount('navigation-menu')
    await m.page.waitForFunction(() => document.querySelector('[data-tobi=navigation-menu-list]')?.hasAttribute('data-tobiglass'))
    await m.page.click('.n-products')
    await opened(m.page, '.p-products')
    await m.page.waitForFunction(() => document.querySelector('.p-products')?.hasAttribute('data-tobiglass'))
    await m.close()
  })

  it('opens a panel with Enter, tabs into it, moves with arrows and closes with Escape back on its button', async () => {
    const m = await mount('navigation-menu')
    await tabTo(m.page, '.n-products')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('Enter')
    await opened(m.page, '.p-products')
    assert.equal(await expanded(m.page, '.n-products'), 'true')
    await m.page.keyboard.press('Tab')
    await focusOn(m.page, '.n-glass')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('ArrowDown')
    await focusOn(m.page, '.n-icons')
    await m.page.keyboard.press('ArrowDown')
    await focusOn(m.page, '.n-templates')
    await m.page.keyboard.press('ArrowUp')
    await focusOn(m.page, '.n-icons')
    await m.page.keyboard.press('Home')
    await focusOn(m.page, '.n-glass')
    await m.page.keyboard.press('End')
    await focusOn(m.page, '.n-templates')
    await m.page.keyboard.press('Escape')
    await closed(m.page, '.p-products')
    await focusOn(m.page, '.n-products')
    assert.equal(await expanded(m.page, '.n-products'), 'false')
    await m.close()
  })

  it('opens a panel at its first link with ArrowDown, and Enter closes it again', async () => {
    const m = await mount('navigation-menu')
    await tabTo(m.page, '.n-products')
    await m.page.keyboard.press('ArrowDown')
    await opened(m.page, '.p-products')
    await focusOn(m.page, '.n-glass')
    await m.page.keyboard.press('Shift+Tab')
    await focusOn(m.page, '.n-products')
    await m.page.keyboard.press('Enter')
    await closed(m.page, '.p-products')
    await m.close()
  })

  it('moves between top items with arrows, Home and End, without wrapping, and every item is a tab stop', async () => {
    const m = await mount('navigation-menu')
    await tabTo(m.page, '.n-products')
    await m.page.keyboard.press('ArrowRight')
    await focusOn(m.page, '.n-docs')
    await m.page.keyboard.press('ArrowRight')
    await focusOn(m.page, '.n-pricing')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('ArrowRight')
    await m.page.waitForTimeout(100)
    assert.ok(await m.page.evaluate(() => document.activeElement?.matches('.n-pricing')), 'stops at the end')
    await m.page.keyboard.press('Home')
    await focusOn(m.page, '.n-products')
    await m.page.keyboard.press('End')
    await focusOn(m.page, '.n-pricing')
    // 펼침 탐색: 맨 위 항목은 모두 Tab으로 간다 (닫힌 판은 건너뛴다)
    await m.page.keyboard.press('Shift+Tab')
    await focusOn(m.page, '.n-docs')
    await m.page.keyboard.press('Shift+Tab')
    await focusOn(m.page, '.n-products')
    assert.equal(await expanded(m.page, '.n-products'), 'false')
    await m.close()
  })

  it('flows Tab from the last link of an open panel to the next item', async () => {
    const m = await mount('navigation-menu')
    await tabTo(m.page, '.n-products')
    await m.page.keyboard.press('Enter')
    await opened(m.page, '.p-products')
    for (const s of ['.n-glass', '.n-icons', '.n-templates', '.n-docs']) {
      await m.page.keyboard.press('Tab')
      await focusOn(m.page, s)
    }
    await m.close()
  })

  it('opens by pointer, switches on hover, and closes when a link is followed', async () => {
    const m = await mount('navigation-menu')
    await m.page.click('.n-products')
    await opened(m.page, '.p-products')
    const docs = await rect(m.page, '.n-docs')
    await m.page.mouse.move(docs.left + docs.width / 2, docs.top + docs.height / 2, { steps: 4 })
    await opened(m.page, '.p-docs')
    await closed(m.page, '.p-products')
    await m.page.click('.n-api')
    await closed(m.page, '.p-docs')
    assert.equal(await m.page.evaluate(() => location.hash), '#api')
    assert.equal(await expanded(m.page, '.n-docs'), 'false')
    await m.close()
  })

  it('turns the chevron over while its panel is open', async () => {
    const m = await mount('navigation-menu')
    const turn = (page) => page.evaluate(() => getComputedStyle(document.querySelector('.n-products [data-tobi=navigation-menu-chevron]')).rotate)
    assert.equal(await turn(m.page), 'none')
    await tabTo(m.page, '.n-products')
    await m.page.keyboard.press('Enter')
    await opened(m.page, '.p-products')
    await m.page.waitForFunction(() => getComputedStyle(document.querySelector('.n-products [data-tobi=navigation-menu-chevron]')).rotate === '180deg', null, { timeout: 5000 })
    await m.close()
  })

  it('gives every link and button a 44 point target', async () => {
    const m = await mount('navigation-menu')
    await m.page.click('.n-products')
    await opened(m.page, '.p-products')
    for (const s of ['.n-products', '.n-docs', '.n-pricing', '.n-glass', '.n-icons', '.n-templates']) {
      const r = await rect(m.page, s)
      assert.ok(r.width >= 44 && r.height >= 44, `${s} ${JSON.stringify(r)}`)
    }
    await m.close()
  })

  it('runs right to left: Products on the right, ArrowLeft moving on', async () => {
    for (const [dir, side, forward] of [
      ['ltr', 'left', 'ArrowRight'],
      ['rtl', 'right', 'ArrowLeft'],
    ]) {
      const m = await mount('navigation-menu', { dir })
      assert.equal(await sideOf(m.page, '.n-products', '.n-pricing'), side, dir)
      await tabTo(m.page, '.n-products')
      await m.page.keyboard.press(forward)
      await focusOn(m.page, '.n-docs')
      await m.close()
    }
  })

  it('stops the chevron turning under reduced motion', async () => {
    const still = /^0s(, 0s)*$/
    const duration = (page) => page.evaluate(() => getComputedStyle(document.querySelector('[data-tobi=navigation-menu-chevron]')).transitionDuration)
    const m = await mount('navigation-menu', { reducedMotion: 'reduce' })
    assert.match(await duration(m.page), still)
    await m.close()
    const n = await mount('navigation-menu', { reducedMotion: 'no-preference' })
    assert.doesNotMatch(await duration(n.page), still)
    await n.close()
  })

  if (ENGINE === 'chromium')
    it('marks the current page with the system highlight in forced colours', async () => {
      const m = await mount('navigation-menu', { forcedColors: 'active' })
      const [paint, highlight] = await m.page.evaluate(() => {
        const probe = document.createElement('span')
        probe.style.backgroundColor = 'Highlight'
        document.body.append(probe)
        return [getComputedStyle(document.querySelector('.n-pricing')).backgroundColor, getComputedStyle(probe).backgroundColor]
      })
      assert.equal(paint, highlight)
      assert.notEqual(await bg(m.page, '.n-docs'), highlight)
      await m.close()
    })
})
