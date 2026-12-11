import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, sideOf, styleOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const active = (page) => page.evaluate(() => document.activeElement?.id ?? '')

describe(`InputGroup (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every control named (${colorScheme})`, async () => {
      const m = await mount('input-group', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('keeps the addon text out of the input’s name and describes it instead', async () => {
    const m = await mount('input-group')
    const tree = await m.page.locator('#g').ariaSnapshot()
    // 이름은 "Website" 그대로: "https://"나 ".com"이 이름에 섞이지 않는다
    assert.match(tree, /- textbox "Website"/)
    assert.match(tree, /- button "Copy"/)
    const description = await m.page.evaluate(() =>
      document
        .querySelector('#site')
        .getAttribute('aria-describedby')
        .split(' ')
        .map((id) => document.getElementById(id)?.textContent)
        .join(''),
    )
    assert.equal(description, 'https://.com')
    await m.close()
  })

  it('focuses the input when addon text is pressed, but leaves addon buttons alone', async () => {
    const m = await mount('input-group')
    // 단추는 제 일을 한다: 칸으로 초점을 빼앗지 않는다
    await m.page.click('#copy')
    assert.equal(await m.page.textContent('#copied'), '1')
    assert.notEqual(await active(m.page), 'site')
    await m.page.click('#pre')
    assert.equal(await active(m.page), 'site')
    await m.page.locator('#site').blur()
    await m.page.click('#post')
    assert.equal(await active(m.page), 'site')
    await m.close()
  })

  it('reaches the addon button by keyboard after the input', async () => {
    const m = await mount('input-group')
    await tabTo(m.page, '#site')
    await m.page.keyboard.press('Tab')
    assert.equal(await active(m.page), 'copy')
    await m.page.keyboard.press('Enter')
    assert.equal(await m.page.textContent('#copied'), '1')
    await m.close()
  })

  it('rings the whole group while the input has focus, and drops the input’s own well', async () => {
    const m = await mount('input-group')
    assert.equal(await styleOf(m.page, '#g', 'box-shadow'), 'none')
    await tabTo(m.page, '#site')
    assert.notEqual(await styleOf(m.page, '#g', 'box-shadow'), 'none')
    // 안의 Input은 제 테두리와 링을 벗는다: 우물 안에 우물이 생기지 않는다
    assert.equal(await styleOf(m.page, '#site', 'border-top-width'), '0px')
    assert.equal(await styleOf(m.page, '#site', 'box-shadow'), 'none')
    assert.notEqual(await styleOf(m.page, '#g', 'border-top-width'), '0px')
    await m.close()
  })

  it('submits only the typed text under the input’s name', async () => {
    const m = await mount('input-group')
    await tabTo(m.page, '#site')
    await m.page.keyboard.type('tobiglass')
    await m.page.keyboard.press('Enter')
    await m.page.waitForFunction(() => document.querySelector('#sent').textContent !== '')
    assert.equal(await m.page.textContent('#sent'), 'tobiglass')
    await m.close()
  })

  it('gives the group a 44 point height', async () => {
    const m = await mount('input-group')
    const h = await m.page.evaluate(() => document.querySelector('#g').getBoundingClientRect().height)
    assert.ok(h >= 44, String(h))
    await m.close()
  })

  it('follows the reading direction', async () => {
    for (const [dir, side] of [
      ['ltr', 'left'],
      ['rtl', 'right'],
    ]) {
      const m = await mount('input-group', { dir })
      assert.equal(await sideOf(m.page, '#pre', '#site'), side, dir)
      assert.equal(await sideOf(m.page, '#site', '#post'), side, dir)
      await m.close()
    }
  })

  it('stops its transitions under reduced motion', async () => {
    const still = /^0s(, 0s)*$/
    const m = await mount('input-group', { reducedMotion: 'reduce' })
    assert.match(await styleOf(m.page, '#g', 'transition-duration'), still)
    await m.close()
    const n = await mount('input-group', { reducedMotion: 'no-preference' })
    assert.doesNotMatch(await styleOf(n.page, '#g', 'transition-duration'), still)
    await n.close()
  })

  if (ENGINE === 'chromium')
    it('rings the group with a system-colour outline in forced colours, where shadows vanish', async () => {
      const m = await mount('input-group', { forcedColors: 'active' })
      await tabTo(m.page, '#site')
      const [style, colour, highlight] = await m.page.evaluate(() => {
        const probe = document.createElement('span')
        probe.style.color = 'Highlight'
        document.body.append(probe)
        const s = getComputedStyle(document.querySelector('#g'))
        return [s.outlineStyle, s.outlineColor, getComputedStyle(probe).color]
      })
      assert.equal(style, 'solid')
      assert.equal(colour, highlight)
      await m.close()
    })
})
