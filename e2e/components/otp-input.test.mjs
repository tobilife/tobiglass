import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, styleOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const input = (id) => `#${id} [data-tobi=otp-input] input`
const slot = (id, n) => `#${id} [data-tobi=otp-input-slot]:nth-child(${n})`
const chars = (page, id) => page.$$eval(`#${id} [data-tobi=otp-input-slot]`, (els) => els.map((el) => el.textContent).join('|'))
const active = (page, id) => page.$$eval(`#${id} [data-tobi=otp-input-slot]`, (els) => els.findIndex((el) => el.hasAttribute('data-active')))

describe(`OTPInput (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every input named (${colorScheme})`, async () => {
      const m = await mount('otp-input', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as one named text field; the drawn slots are not read', async () => {
    const m = await mount('otp-input')
    assert.match(await m.page.locator('#code').ariaSnapshot(), /- textbox "Verification code"/)
    // 칸에 그린 "1", "2"는 따로 읽히지 않는다: 줄은 입력 하나뿐
    const off = (await m.page.locator('#off').ariaSnapshot()).trim()
    assert.match(off, /^- textbox "Old code" \[disabled\]/)
    assert.equal(off.split('\n').length, 1, off)
    assert.equal(await m.page.getAttribute(input('code'), 'autocomplete'), 'one-time-code')
    await m.close()
  })

  it('fills the slots as digits are typed and drops anything else', async () => {
    const m = await mount('otp-input')
    const { page } = m
    await tabTo(page, input('code'))
    await page.keyboard.type('12a3')
    assert.equal(await page.inputValue(input('code')), '123')
    assert.equal(await chars(page, 'code'), '1|2|3|||')
    assert.equal(await active(page, 'code'), 3)
    await page.keyboard.type('456')
    assert.equal(await chars(page, 'code'), '1|2|3|4|5|6')
    assert.notEqual(await page.getAttribute('#code [data-tobi=otp-input]', 'data-complete'), null)
    await m.close()
  })

  it('moves a slot at a time with the arrows, Home and End, and deletes with Backspace', async () => {
    const m = await mount('otp-input')
    const { page } = m
    await tabTo(page, input('code'))
    await page.keyboard.type('123')
    await page.keyboard.press('Backspace')
    assert.equal(await page.inputValue(input('code')), '12')
    await page.keyboard.press('ArrowLeft')
    assert.equal(await active(page, 'code'), 1)
    // 고른 칸에 치면 그 글자를 바꾼다
    await page.keyboard.type('9')
    assert.equal(await page.inputValue(input('code')), '19')
    await page.keyboard.press('Home')
    assert.equal(await active(page, 'code'), 0)
    await page.keyboard.press('End')
    assert.equal(await active(page, 'code'), 2)
    await m.close()
  })

  it('fills every slot from one paste, without spaces and dashes', async () => {
    const m = await mount('otp-input')
    const { page } = m
    await page.focus(input('split'))
    const seen = await page.$eval(input('split'), (el) => {
      const data = new DataTransfer()
      data.setData('text/plain', '98 76-54')
      const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true })
      // 엔진마다 생성자가 clipboardData를 다르게 다룬다(Firefox는 스크립트가 만든 이벤트에서 빈 값을 돌려준다):
      // 같은 DataTransfer를 직접 붙여 모든 엔진이 같은 붙여 넣기를 보게 한다
      Object.defineProperty(event, 'clipboardData', { value: data })
      el.dispatchEvent(event)
      return { read: event.clipboardData.getData('text/plain'), handled: event.defaultPrevented, value: el.value }
    })
    assert.equal(await page.inputValue(input('split')), '987654', JSON.stringify(seen))
    assert.equal(await chars(page, 'split'), '9|8|7|6|5|4')
    await m.close()
  })

  it('shows a focus ring around the slots and marks the slot being typed', async () => {
    // 전환 없이 바로 칠해진 색을 읽는다
    const m = await mount('otp-input', { reducedMotion: 'reduce' })
    assert.equal(await active(m.page, 'code'), -1)
    await tabTo(m.page, input('code'))
    assert.ok(await hasFocusRing(m.page))
    assert.equal(await active(m.page, 'code'), 0)
    assert.notEqual(await styleOf(m.page, slot('code', 1), 'border-top-color'), await styleOf(m.page, slot('code', 2), 'border-top-color'))
    await m.close()
  })

  it('submits the whole code under its name, and never a partial one', async () => {
    const m = await mount('otp-input')
    const { page } = m
    await tabTo(page, input('code'))
    await page.keyboard.type('1234')
    assert.equal(await page.$eval(input('code'), (el) => el.checkValidity()), false)
    await page.keyboard.press('Enter')
    assert.equal(await page.textContent('#sent'), '')
    await page.keyboard.type('56')
    await page.keyboard.press('Enter')
    assert.equal(await page.textContent('#sent'), '123456')
    await m.close()
  })

  it('lays the slots out and steps through them in reading order', async () => {
    for (const [dir, side, back, forward] of [
      ['ltr', 'left', 'ArrowLeft', 'ArrowRight'],
      ['rtl', 'right', 'ArrowRight', 'ArrowLeft'],
    ]) {
      const m = await mount('otp-input', { dir })
      const { page } = m
      assert.equal(await sideOf(page, slot('code', 1), slot('code', 2)), side, dir)
      await tabTo(page, input('code'))
      await page.keyboard.type('123')
      await page.keyboard.press(back)
      assert.equal(await active(page, 'code'), 2, `${dir} back`)
      await page.keyboard.press(forward)
      assert.equal(await active(page, 'code'), 3, `${dir} forward`)
      await m.close()
    }
  })

  it('blinks its caret, but not for reduced motion', async () => {
    for (const [reducedMotion, name] of [
      ['no-preference', 'tobi-otp-caret'],
      ['reduce', 'none'],
    ]) {
      const m = await mount('otp-input', { reducedMotion })
      await tabTo(m.page, input('code'))
      await m.page.waitForSelector('#code [data-tobi=otp-input-caret]')
      assert.equal(await styleOf(m.page, '#code [data-tobi=otp-input-caret]', 'animation-name'), name, reducedMotion)
      await m.close()
    }
  })

  if (ENGINE === 'chromium')
    it('keeps slot edges and an outline focus ring in forced colours', async () => {
      const m = await mount('otp-input', { forcedColors: 'active' })
      assert.notEqual(await styleOf(m.page, slot('code', 1), 'border-top-style'), 'none')
      await tabTo(m.page, input('code'))
      assert.equal(await styleOf(m.page, input('code'), 'outline-style'), 'solid')
      assert.equal(await styleOf(m.page, slot('code', 1), 'outline-style'), 'solid')
      await m.close()
    })
})
