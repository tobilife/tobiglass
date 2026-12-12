import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { hasFocusRing, tabTo, unnamed } from '../lib/a11y.mjs'
import { count, ENGINE, focusedText, listen, open, sent, shutdown } from '../lib/element.mjs'

after(shutdown)

const TAG = 'tobi-listbox'
const values = (page, id) => page.evaluate((id) => document.getElementById(id).values, id)
const option = (page, name) => page.getByRole('option', { name, exact: true })
const nextFrame = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r())))

describe(`<tobi-listbox> (${ENGINE})`, () => {
  it('reads as named listboxes of options, with selected, disabled and grouped options marked', async () => {
    const { page, errors, close } = await open('listbox', TAG)
    assert.deepEqual(errors, [])
    assert.equal(await page.getByRole('listbox', { name: 'Fruit', exact: true }).count(), 1)
    assert.equal(await page.locator('#fruit').getByRole('option').count(), 5)
    assert.equal(await option(page, 'Apple').getAttribute('aria-selected'), 'true')
    assert.equal(await page.getByRole('option', { name: 'Cherry', exact: true, disabled: true }).count(), 1)
    assert.equal(await page.getAttribute('#toppings', 'aria-multiselectable'), 'true')
    assert.equal(await page.getByRole('group', { name: 'Classic', exact: true }).count(), 1)
    assert.equal(await page.locator('#toppings').getByRole('option').count(), 4)
    // data-glass는 전역 번들이 붙인다: 붙을 때까지 기다린다
    await page.waitForFunction(() => document.querySelector('#toppings').hasAttribute('data-tobiglass'), null, { timeout: 5000 })
    assert.deepEqual(await unnamed(page), [])
    await close()
  })

  it('single: arrows select and skip the disabled option, Home, End and typing jump, one tab stop', async () => {
    const { page, close } = await open('listbox', TAG)
    await listen(page, '#fruit', 'change')
    await tabTo(page, '#fruit [role=option]')
    assert.equal(await focusedText(page), 'Apple')
    assert.ok(await hasFocusRing(page))
    await page.keyboard.press('ArrowDown')
    assert.equal(await focusedText(page), 'Banana')
    assert.deepEqual(await sent(page, '#f', 'fruit'), ['banana'])
    await page.keyboard.press('ArrowDown')
    assert.equal(await focusedText(page), 'Date')
    await page.keyboard.press('End')
    assert.equal(await focusedText(page), 'Elderberry')
    // 목록은 끝에서 돌지 않는다
    await page.keyboard.press('ArrowDown')
    assert.equal(await focusedText(page), 'Elderberry')
    await page.keyboard.press('Home')
    assert.equal(await focusedText(page), 'Apple')
    await page.keyboard.press('d')
    assert.equal(await focusedText(page), 'Date')
    assert.equal(await page.getAttribute('#fruit', 'value'), 'date')
    assert.equal(await count(page, '#fruit', 'change'), 5)
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement.closest('#fruit')), null)
    // 돌아오면 고른 것에 선다
    await page.keyboard.press('Shift+Tab')
    assert.equal(await focusedText(page), 'Date')
    await close()
  })

  it('multiple: Space and clicks toggle, Shift+arrows extend, Ctrl+A selects all, every value is submitted', async () => {
    const { page, close } = await open('listbox', TAG)
    await listen(page, '#toppings', 'change')
    assert.deepEqual(await values(page, 'toppings'), ['cheese'])
    await option(page, 'Ham').click()
    assert.deepEqual(await values(page, 'toppings'), ['cheese', 'ham'])
    await option(page, 'Cheese').click()
    assert.deepEqual(await values(page, 'toppings'), ['ham'])
    // 화살표는 초점만 옮긴다
    await page.keyboard.press('ArrowDown')
    assert.equal(await focusedText(page), 'Ham')
    await page.keyboard.press('ArrowDown')
    assert.equal(await focusedText(page), 'Basil')
    assert.deepEqual(await values(page, 'toppings'), ['ham'])
    await page.keyboard.press('Space')
    assert.deepEqual(await values(page, 'toppings'), ['ham', 'basil'])
    await page.keyboard.press('Shift+ArrowDown')
    assert.deepEqual(await values(page, 'toppings'), ['ham', 'basil', 'rocket'])
    await page.keyboard.press('ControlOrMeta+a')
    assert.deepEqual((await values(page, 'toppings')).sort(), ['basil', 'cheese', 'ham', 'rocket'])
    assert.deepEqual((await sent(page, '#f', 'toppings')).sort(), ['basil', 'cheese', 'ham', 'rocket'])
    assert.equal(await count(page, '#toppings', 'change'), 5)
    // 모두 골라져 있으면 Ctrl/⌘+A는 모두 뺀다
    await page.keyboard.press('ControlOrMeta+a')
    assert.deepEqual(await values(page, 'toppings'), [])
    assert.equal(await count(page, '#toppings', 'change'), 6)
    await page.locator('#reset').click()
    assert.deepEqual(await values(page, 'toppings'), ['cheese'])
    await close()
  })

  it('a list drawn by script: selection survives filtering and redrawing, required blocks the form', async () => {
    const { page, close } = await open('listbox', TAG)
    const valid = () => page.evaluate(() => document.getElementById('city').checkValidity())
    assert.equal(await page.locator('#city').getByRole('option').count(), 5)
    assert.equal(await valid(), false)
    await option(page, 'Lyon').click()
    assert.equal(await valid(), true)
    await page.evaluate(() => renderCities('m'))
    await nextFrame(page)
    assert.equal(await page.locator('#city').getByRole('option').count(), 2)
    assert.deepEqual(await sent(page, '#f', 'city'), ['lyon'])
    await page.evaluate(() => renderCities(''))
    await nextFrame(page)
    assert.equal(await option(page, 'Lyon').getAttribute('aria-selected'), 'true')
    // 숨긴 항목은 건너뛴다
    await page.evaluate(() => (document.querySelector('#city [data-value=london]').hidden = true))
    await nextFrame(page)
    await option(page, 'Lisbon').click()
    await page.keyboard.press('ArrowDown')
    assert.equal(await focusedText(page), 'Lyon')
    await close()
  })

  it('horizontal lists use left and right, flipped in right-to-left text', async () => {
    const { page, close } = await open('listbox', TAG, { dir: 'rtl' })
    await page.evaluate(() => document.getElementById('fruit').setAttribute('orientation', 'horizontal'))
    assert.equal(await page.getAttribute('#fruit', 'aria-orientation'), 'horizontal')
    await option(page, 'Apple').focus()
    await page.keyboard.press('ArrowDown')
    assert.equal(await focusedText(page), 'Apple')
    await page.keyboard.press('ArrowLeft')
    assert.equal(await focusedText(page), 'Banana')
    await close()
  })

  it('the glass layer that Safari and Firefox put inside the list is not an option', async () => {
    const { page, close } = await open('listbox', TAG)
    // WebGL 유리가 붙이는 캔버스를 흉내 낸다 (Chromium은 캔버스를 쓰지 않는다)
    await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      canvas.setAttribute('data-tobiglass-canvas', '')
      canvas.setAttribute('aria-hidden', 'true')
      document.getElementById('toppings').prepend(canvas)
    })
    await nextFrame(page)
    assert.equal(await page.evaluate(() => document.getElementById('toppings').options.length), 4)
    assert.deepEqual(await page.evaluate(() => [...document.querySelector('#toppings > canvas').attributes].map((a) => a.name).sort()), ['aria-hidden', 'data-tobiglass-canvas'])
    await option(page, 'Ham').focus()
    await page.keyboard.press('ControlOrMeta+a')
    assert.deepEqual((await values(page, 'toppings')).sort(), ['basil', 'cheese', 'ham', 'rocket'])
    await close()
  })

  it('a disabled list takes no focus and no clicks', async () => {
    const { page, close } = await open('listbox', TAG)
    await page.evaluate(() => (document.getElementById('fruit').disabled = true))
    assert.equal(await page.getAttribute('#fruit', 'aria-disabled'), 'true')
    assert.equal(await page.locator('#fruit [tabindex]').count(), 0)
    await option(page, 'Banana').click({ force: true })
    assert.equal(await page.evaluate(() => document.getElementById('fruit').value), 'apple')
    assert.deepEqual(await sent(page, '#f', 'fruit'), [])
    // 다시 켜면 탭 정지가 돌아온다
    await page.evaluate(() => (document.getElementById('fruit').disabled = false))
    assert.equal(await page.getAttribute('#fruit', 'aria-disabled'), null)
    assert.equal(await page.locator('#fruit [tabindex="0"]').count(), 1)
    await close()
  })

  it('an option selected in the markup is drawn selected at once, not faded in', async () => {
    const { page, close } = await open('listbox', TAG)
    assert.equal(await page.evaluate(() => document.querySelector('#fruit [data-value=apple]').getAnimations().length), 0)
    // 그 뒤의 고르기는 전환한다
    await page.waitForFunction(() => document.getElementById('fruit').hasAttribute('data-ready'))
    assert.notEqual(await page.evaluate(() => getComputedStyle(document.querySelector('#fruit [data-value=banana]')).transitionDuration), '0s')
    await close()
  })

  it('reduced motion stops the check from springing', async () => {
    const { page, close } = await open('listbox', TAG, { reducedMotion: 'reduce' })
    const duration = await page.evaluate(() => getComputedStyle(document.querySelector('#fruit [data-value=apple]'), '::after').transitionDuration)
    assert.match(duration, /^0s(, 0s)*$/)
    await close()
  })

  // 강제 색은 Chromium만 흉내 낸다
  if (ENGINE === 'chromium')
    it('forced colours mark the selection with Highlight', async () => {
      const { page, close } = await open('listbox', TAG, { forcedColors: 'active' })
      const [selected, other, highlight, adjust] = await page.evaluate(() => {
        const probe = document.createElement('span')
        probe.style.backgroundColor = 'Highlight'
        document.body.append(probe)
        const bg = (s) => getComputedStyle(document.querySelector(s)).backgroundColor
        return [bg('#fruit [data-value=apple]'), bg('#fruit [data-value=banana]'), getComputedStyle(probe).backgroundColor, getComputedStyle(document.querySelector('#fruit [data-value=apple]')).forcedColorAdjust]
      })
      assert.equal(selected, highlight)
      assert.notEqual(other, highlight)
      assert.equal(adjust, 'none')
      await close()
    })
})
