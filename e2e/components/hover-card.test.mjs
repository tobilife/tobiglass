import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const focusOn = (page, s) => page.waitForFunction((s) => document.activeElement?.matches(s) ?? false, s, { timeout: 5000 })
/** 카드가 보이는가 (닫히는 중은 뺀다) */
const opened = (page) =>
  page.waitForFunction(() => {
    const el = document.querySelector('.card')
    return !!el && el.checkVisibility() && !el.hasAttribute('data-ending-style')
  }, null, { timeout: 5000 })
const closed = (page) =>
  page.waitForFunction(() => {
    const el = document.querySelector('.card')
    return !el || !el.checkVisibility()
  }, null, { timeout: 5000 })
/** 열고 닫힘의 전환이 끝날 때까지 (WebKit은 바뀐 전환을 놓칠 수 있어 조금 더 기다린다) */
const settled = async (page, s) => {
  await page.waitForFunction((s) => document.querySelector(s)?.getAnimations().every((a) => a.playState !== 'running') ?? false, s, { timeout: 5000 })
  await page.waitForTimeout(400)
}
const isOpen = (page) => page.evaluate(() => !!document.querySelector('.card')?.checkVisibility())

describe(`HoverCard (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with the link named (${colorScheme})`, async () => {
      const m = await mount('hover-card', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a plain link in the sentence, with no card until asked', async () => {
    const m = await mount('hover-card')
    const tree = await m.page.locator('#byline').ariaSnapshot()
    assert.match(tree, /- link "@ada"/)
    assert.doesNotMatch(tree, /button|dialog/)
    assert.equal(await m.page.locator('.card').count(), 0)
    await m.close()
  })

  it('opens a glass card when the pointer rests on the link, and closes when it leaves', async () => {
    const m = await mount('hover-card')
    await m.page.hover('.who')
    await opened(m.page)
    await m.page.waitForFunction(() => document.querySelector('.card')?.hasAttribute('data-tobiglass'), null, { timeout: 5000 })
    assert.ok(await m.page.evaluate(() => document.querySelector('.who').hasAttribute('data-open')))
    // 판으로 옮겨 가도 열린 채다
    const card = await rect(m.page, '.card')
    await m.page.mouse.move(card.left + card.width / 2, card.top + card.height / 2, { steps: 6 })
    await m.page.waitForTimeout(400)
    assert.ok(await isOpen(m.page), 'the card stays open while the pointer is on it')
    await m.page.mouse.move(600, 700, { steps: 4 })
    await closed(m.page)
    await m.close()
  })

  it('opens from keyboard focus, lets Tab into the card, and closes on Escape with focus back on the link', async () => {
    const m = await mount('hover-card')
    await tabTo(m.page, '.who')
    assert.ok(await hasFocusRing(m.page))
    // 링은 집 강조색이다 (브라우저 기본 링이 아니다)
    const [ring, accent] = await m.page.evaluate(() => {
      const probe = document.createElement('span')
      probe.style.color = 'var(--tobi-accent)'
      document.body.append(probe)
      return [getComputedStyle(document.activeElement).outlineColor, getComputedStyle(probe).color]
    })
    assert.equal(ring, accent)
    await opened(m.page)
    await focusOn(m.page, '.who')
    await m.page.keyboard.press('Tab')
    await focusOn(m.page, '.follow')
    assert.ok(await isOpen(m.page), 'focus inside keeps the card open')
    await m.page.keyboard.press('Escape')
    await closed(m.page)
    await focusOn(m.page, '.who')
    await m.close()
  })

  it('closes when focus moves on past the card', async () => {
    const m = await mount('hover-card')
    await tabTo(m.page, '.who')
    await opened(m.page)
    await m.page.keyboard.press('Tab')
    await focusOn(m.page, '.follow')
    await m.page.keyboard.press('Tab')
    await closed(m.page)
    await m.close()
  })

  it('still follows the link on Enter', async () => {
    const m = await mount('hover-card')
    await tabTo(m.page, '.who')
    await m.page.keyboard.press('Enter')
    await m.page.waitForFunction(() => location.hash === '#ada', null, { timeout: 5000 })
    await m.close()
  })

  it('lines the card up with the start of the link, mirrored right to left', async () => {
    for (const dir of ['ltr', 'rtl']) {
      const m = await mount('hover-card', { dir })
      await m.page.hover('.who')
      await opened(m.page)
      await settled(m.page, '.card')
      const [link, card] = [await rect(m.page, '.who'), await rect(m.page, '.card')]
      if (dir === 'ltr') assert.ok(Math.abs(card.left - link.left) <= 2, `ltr: card ${card.left} link ${link.left}`)
      else assert.ok(Math.abs(card.right - link.right) <= 2, `rtl: card ${card.right} link ${link.right}`)
      assert.ok(card.top >= link.bottom, 'below the link')
      assert.equal(await m.page.evaluate(() => getComputedStyle(document.querySelector('.card')).direction), dir)
      await m.close()
    }
  })

  it('only fades the card in under reduced motion', async () => {
    const property = async (reducedMotion) => {
      const m = await mount('hover-card', { reducedMotion })
      await m.page.hover('.who')
      await opened(m.page)
      const value = await m.page.evaluate(() => getComputedStyle(document.querySelector('.card')).transitionProperty)
      await m.close()
      return value
    }
    assert.equal(await property('reduce'), 'opacity')
    assert.match(await property('no-preference'), /scale/)
  })
})
