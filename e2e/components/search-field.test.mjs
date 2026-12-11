import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, styleOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const CLEAR = '#f [data-tobi=search-field-clear]'
const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const valueOf = (page, s) => page.evaluate((s) => document.querySelector(s).value, s)
const active = (page) => page.evaluate(() => document.activeElement?.id ?? '')

/** 칸에 초점을 주고 글자를 친 뒤 지우기 단추가 나타날 때까지 기다린다. */
async function typeInto(page, text) {
  await tabTo(page, '#s')
  await page.keyboard.type(text)
  await page.locator(CLEAR).waitFor({ timeout: 5000 })
}

describe(`SearchField (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every control named (${colorScheme})`, async () => {
      const m = await mount('search-field', { colorScheme })
      // 글자가 든 칸은 수화 뒤에 지우기 단추가 생긴다: 그것도 이름이 있어야 한다
      await m.page.locator('#pre [data-tobi=search-field-clear]').waitFor({ timeout: 5000 })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a named searchbox, with a named clear button only while there is text', async () => {
    const m = await mount('search-field')
    assert.match(await m.page.locator('#f').ariaSnapshot(), /- searchbox "Search docs"/)
    assert.doesNotMatch(await m.page.locator('#f').ariaSnapshot(), /button/)
    await m.page.locator('#pre [data-tobi=search-field-clear]').waitFor({ timeout: 5000 })
    const pre = await m.page.locator('#pre').ariaSnapshot()
    assert.match(pre, /- searchbox "Search people"/)
    assert.match(pre, /- button "Clear search"/)
    // 돋보기는 읽지 않는다
    assert.doesNotMatch(pre, /img|graphics/)
    await m.close()
  })

  it('reports typing through onValueChange and clears with Escape, keeping focus', async () => {
    const m = await mount('search-field')
    await typeInto(m.page, 'glass')
    assert.equal(await m.page.textContent('#value'), 'glass')
    await m.page.keyboard.press('Escape')
    await m.page.locator(CLEAR).waitFor({ state: 'detached', timeout: 5000 })
    assert.equal(await valueOf(m.page, '#s'), '')
    assert.equal(await m.page.textContent('#value'), '')
    assert.equal(await active(m.page), 's')
    await m.close()
  })

  it('reaches the clear button by Tab, shows its focus ring, and clears with Enter', async () => {
    const m = await mount('search-field')
    await typeInto(m.page, 'abc')
    await m.page.keyboard.press('Tab')
    assert.ok(await m.page.evaluate((s) => document.activeElement === document.querySelector(s), CLEAR), 'clear button focused')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('Enter')
    await m.page.locator(CLEAR).waitFor({ state: 'detached', timeout: 5000 })
    assert.equal(await valueOf(m.page, '#s'), '')
    assert.equal(await m.page.textContent('#value'), '')
    // 비운 뒤 초점은 칸으로 돌아간다
    assert.equal(await active(m.page), 's')
    await m.close()
  })

  it('gives the clear button a 44 point target around its small circle', async () => {
    const m = await mount('search-field')
    await typeInto(m.page, 'abc')
    const b = await rect(m.page, CLEAR)
    assert.ok(b.width < 44, 'draws smaller than its target')
    const x = b.left + b.width / 2
    const y = b.top - 6
    const hit = await m.page.evaluate(({ x, y, s }) => document.elementFromPoint(x, y)?.closest('button') === document.querySelector(s), { x, y, s: CLEAR })
    assert.ok(hit, 'hit area extends past the drawn edge')
    await m.page.mouse.click(x, y)
    await m.page.locator(CLEAR).waitFor({ state: 'detached', timeout: 5000 })
    assert.equal(await valueOf(m.page, '#s'), '')
    await m.close()
  })

  it('rings the whole well while the input has focus', async () => {
    const m = await mount('search-field')
    assert.equal(await styleOf(m.page, '#f [data-tobi=search-field]', 'box-shadow'), 'none')
    await tabTo(m.page, '#s')
    assert.notEqual(await styleOf(m.page, '#f [data-tobi=search-field]', 'box-shadow'), 'none')
    await m.close()
  })

  it('focuses the input when the magnifier is pressed', async () => {
    const m = await mount('search-field')
    await m.page.click('#f [data-tobi=search-field-icon]')
    assert.equal(await active(m.page), 's')
    await m.close()
  })

  it('submits its text under its name with Enter', async () => {
    const m = await mount('search-field')
    await tabTo(m.page, '#s')
    await m.page.keyboard.type('liquid')
    await m.page.keyboard.press('Enter')
    await m.page.waitForFunction(() => document.querySelector('#sent').textContent !== '')
    assert.equal(await m.page.textContent('#sent'), 'liquid')
    await m.close()
  })

  it('draws the input bare inside the well, so only the well has a border', async () => {
    const m = await mount('search-field')
    assert.equal(await styleOf(m.page, '#s', 'border-top-width'), '0px')
    assert.notEqual(await styleOf(m.page, '#f [data-tobi=search-field]', 'border-top-width'), '0px')
    await m.close()
  })

  it('follows the reading direction', async () => {
    for (const [dir, start, end] of [
      ['ltr', 'left', 'right'],
      ['rtl', 'right', 'left'],
    ]) {
      const m = await mount('search-field', { dir })
      await m.page.locator('#pre [data-tobi=search-field-clear]').waitFor({ timeout: 5000 })
      assert.equal(await sideOf(m.page, '#pre [data-tobi=search-field-icon]', '#p'), start, `${dir} icon`)
      assert.equal(await sideOf(m.page, '#pre [data-tobi=search-field-clear]', '#p'), end, `${dir} clear`)
      await m.close()
    }
  })

  it('stops its transitions under reduced motion', async () => {
    const still = /^0s(, 0s)*$/
    const m = await mount('search-field', { reducedMotion: 'reduce' })
    assert.match(await styleOf(m.page, '#f [data-tobi=search-field]', 'transition-duration'), still)
    await m.close()
    const n = await mount('search-field', { reducedMotion: 'no-preference' })
    assert.doesNotMatch(await styleOf(n.page, '#f [data-tobi=search-field]', 'transition-duration'), still)
    await n.close()
  })

  if (ENGINE === 'chromium')
    it('rings the well with a system-colour outline in forced colours, where shadows vanish', async () => {
      const m = await mount('search-field', { forcedColors: 'active' })
      await tabTo(m.page, '#s')
      const [style, colour, highlight] = await m.page.evaluate(() => {
        const probe = document.createElement('span')
        probe.style.color = 'Highlight'
        document.body.append(probe)
        const s = getComputedStyle(document.querySelector('#f [data-tobi=search-field]'))
        return [s.outlineStyle, s.outlineColor, getComputedStyle(probe).color]
      })
      assert.equal(style, 'solid')
      assert.equal(colour, highlight)
      await m.close()
    })
})
