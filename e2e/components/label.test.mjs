import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const active = (page) => page.evaluate(() => document.activeElement?.id ?? '')
/** UI SDK Label은 수화 뒤에 <label>이 닿지 못하는 조작 요소에 aria-labelledby를 쓴다 */
const named = (page) => page.waitForSelector('#vol[aria-labelledby]', { timeout: 5000 })

describe(`Label (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every control named (${colorScheme})`, async () => {
      const m = await mount('label', { colorScheme })
      await named(m.page)
      await assertClean(assert, m)
      await m.close()
    })

  it('names each control, reading "required" for the asterisk', async () => {
    const m = await mount('label')
    await named(m.page)
    const tree = await m.page.locator('#f').ariaSnapshot()
    assert.match(tree, /- textbox "Email required"/)
    assert.doesNotMatch(tree, /\*/)
    assert.match(tree, /- checkbox "Accept terms"/)
    assert.match(tree, /- slider "Volume"/)
    await m.close()
  })

  it('shows the asterisk and hides the word "required" from sight', async () => {
    const m = await mount('label')
    const [mark, word] = await m.page.evaluate(() =>
      ['[data-tobi=label-required]', '[data-tobi=sr]'].map((s) => {
        const r = document.querySelector(`label[for=email] ${s}`).getBoundingClientRect()
        return { w: r.width, h: r.height }
      }),
    )
    assert.ok(mark.w > 2 && mark.h > 2, JSON.stringify(mark))
    assert.ok(word.w <= 1 && word.h <= 1, JSON.stringify(word))
    await m.close()
  })

  it('moves focus to its input when pressed', async () => {
    const m = await mount('label')
    await m.page.click('label[for=email]')
    assert.equal(await active(m.page), 'email')
    await m.close()
  })

  it('moves focus to a control a native label cannot reach, which then works from the keyboard', async () => {
    const m = await mount('label')
    await named(m.page)
    await m.page.click('label[for=vol]')
    assert.equal(await active(m.page), 'vol')
    await m.page.keyboard.press('ArrowRight')
    assert.equal(await m.page.getAttribute('#vol', 'aria-valuenow'), '5')
    await m.close()
  })

  it('checks a wrapped checkbox once per press, and the form sends it', async () => {
    const m = await mount('label')
    const sent = () => m.page.evaluate(() => new FormData(document.querySelector('#f')).get('terms'))
    assert.equal(await sent(), null)
    await m.page.getByText('Accept terms').click()
    assert.equal(await sent(), 'yes')
    await m.page.getByText('Accept terms').click()
    assert.equal(await sent(), null)
    await m.close()
  })

  it('gives a wrapped checkbox a 44 point row', async () => {
    const m = await mount('label')
    const h = await m.page.evaluate(() => document.querySelector('#terms-label').getBoundingClientRect().height)
    assert.ok(h >= 44, String(h))
    await m.close()
  })

  it('puts the asterisk after the words, in reading order', async () => {
    for (const [dir, side] of [
      ['ltr', 'right'],
      ['rtl', 'left'],
    ]) {
      const m = await mount('label', { dir })
      // 라벨 상자는 칸 너비로 늘어날 수 있다: 상자가 아니라 글자 자체와 견준다
      const got = await m.page.evaluate(() => {
        const label = document.querySelector('label[for=email]')
        const text = [...label.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim())
        const range = document.createRange()
        range.selectNodeContents(text)
        const t = range.getBoundingClientRect()
        const mark = label.querySelector('[data-tobi=label-required]').getBoundingClientRect()
        return mark.left + mark.width / 2 > t.left + t.width / 2 ? 'right' : 'left'
      })
      assert.equal(got, side, dir)
      await m.close()
    }
  })

  if (ENGINE === 'chromium')
    it('draws the asterisk in a system colour in forced colours', async () => {
      const m = await mount('label', { forcedColors: 'active' })
      const [mark, text] = await m.page.evaluate(() => {
        const probe = document.createElement('span')
        probe.style.color = 'CanvasText'
        document.body.append(probe)
        return [getComputedStyle(document.querySelector('[data-tobi=label-required]')).color, getComputedStyle(probe).color]
      })
      assert.equal(mark, text)
      await m.close()
    })
})
