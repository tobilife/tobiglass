import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { hasFocusRing, tabTo, unnamed } from '../lib/a11y.mjs'
import { count, ENGINE, focusedText, listen, open, sent, shutdown } from '../lib/element.mjs'

after(shutdown)

const TAG = 'tobi-radio-group'
/** 묶음의 라디오들: 값, 골랐는지, 탭 순서 */
const state = (page, id) =>
  page.evaluate((id) => [...document.getElementById(id).querySelectorAll('tobi-radio')].map((r) => `${r.value}:${r.getAttribute('aria-checked')}:${r.getAttribute('tabindex')}`), id)
const value = (page, id) => page.evaluate((id) => document.getElementById(id).value, id)

describe(`<tobi-radio-group> (${ENGINE})`, () => {
  it('loads through the global bundle and reads as named radio groups', async () => {
    const { page, errors, close } = await open('radio-group', TAG)
    assert.deepEqual(errors, [])
    assert.equal(await page.getByRole('radiogroup', { name: 'Size', exact: true }).count(), 1)
    assert.equal(await page.getByRole('radiogroup', { name: 'Delivery', exact: true }).count(), 1)
    assert.equal(await page.getByRole('radio', { name: 'Large', exact: true, disabled: true }).count(), 1)
    assert.equal(await page.getByRole('radio', { name: 'Pro', exact: true, checked: true }).count(), 1)
    assert.equal(await page.getAttribute('#size', 'aria-required'), 'true')
    assert.equal(await page.getAttribute('#plan', 'aria-orientation'), 'horizontal')
    assert.deepEqual(await unnamed(page), [])
    await close()
  })

  it('starts from the value attribute, a checked radio, or nothing, and submits it', async () => {
    const { page, close } = await open('radio-group', TAG)
    // 꺼진 라디오는 탭 순서에도, 누르기의 초점에도 없다 (네이티브와 같다)
    assert.deepEqual(await state(page, 'size'), ['s:false:0', 'm:false:-1', 'l:false:null', 'xl:false:-1'])
    assert.deepEqual(await state(page, 'plan'), ['free:false:-1', 'pro:true:0', 'team:false:-1'])
    assert.deepEqual(await sent(page, '#f', 'size'), [])
    assert.deepEqual(await sent(page, '#f', 'plan'), ['pro'])
    assert.deepEqual(await sent(page, '#f', 'ship'), ['std'])
    await close()
  })

  it('keeps a value a script set before the element was defined', async () => {
    const { page, close } = await open('radio-group', TAG)
    assert.equal(await value(page, 'late'), 'b')
    assert.deepEqual(await state(page, 'late'), ['a:false:-1', 'b:true:0'])
    assert.equal(await page.getByRole('radiogroup', { name: 'Colour', exact: true }).count(), 1)
    await close()
  })

  it('one tab stop; arrows move and select, skip the disabled radio and wrap; Space selects', async () => {
    const { page, close } = await open('radio-group', TAG)
    await listen(page, '#size', 'change')
    await listen(page, '#size', 'input')
    await tabTo(page, '#size tobi-radio')
    assert.equal(await focusedText(page), 'Small')
    assert.ok(await hasFocusRing(page) || (await page.evaluate(() => getComputedStyle(document.activeElement.shadowRoot.querySelector('.box')).outlineStyle)) !== 'none')
    // 아무것도 고르지 않았을 때 Space는 초점 받은 것을 고른다
    await page.keyboard.press('Space')
    assert.equal(await value(page, 'size'), 's')
    await page.keyboard.press('ArrowDown')
    assert.equal(await value(page, 'size'), 'm')
    await page.keyboard.press('ArrowDown')
    assert.equal(await value(page, 'size'), 'xl')
    assert.equal(await focusedText(page), 'Extra large')
    await page.keyboard.press('ArrowRight')
    assert.equal(await value(page, 'size'), 's')
    await page.keyboard.press('ArrowUp')
    assert.equal(await value(page, 'size'), 'xl')
    assert.equal(await count(page, '#size', 'change'), 5)
    assert.equal(await count(page, '#size', 'input'), 5)
    assert.deepEqual(await sent(page, '#f', 'size'), ['xl'])
    // 탭 정지는 하나: Tab이면 다음 묶음으로 간다
    await page.keyboard.press('Tab')
    assert.equal(await focusedText(page), 'Pro')
    await close()
  })

  it('flips left and right in right-to-left text', async () => {
    const { page, close } = await open('radio-group', TAG, { dir: 'rtl' })
    await page.locator('#plan tobi-radio[value=pro]').focus()
    await page.keyboard.press('ArrowLeft')
    assert.equal(await value(page, 'plan'), 'team')
    await page.keyboard.press('ArrowRight')
    assert.equal(await value(page, 'plan'), 'pro')
    await close()
  })

  it('a click selects, also on card content; a disabled radio or the chosen one sends no change', async () => {
    const { page, close } = await open('radio-group', TAG)
    await listen(page, '#ship', 'change')
    await page.locator('#ship strong', { hasText: 'Express' }).click()
    assert.equal(await value(page, 'ship'), 'exp')
    await page.locator('#ship tobi-radio[value=exp]').click()
    await listen(page, '#size', 'change')
    await page.locator('#size tobi-radio[value=l]').click({ force: true })
    assert.equal(await value(page, 'size'), '')
    assert.equal(await count(page, '#ship', 'change'), 1)
    assert.equal(await count(page, '#size', 'change'), 0)
    // 카드에서는 유리 동그라미가 글 끝으로 간다 (::part)
    const order = await page.evaluate(() => {
      const radio = document.querySelector('#ship tobi-radio[value=exp]')
      return radio.shadowRoot.querySelector('.box').getBoundingClientRect().left > radio.querySelector('strong').getBoundingClientRect().left
    })
    assert.equal(order, true)
    await close()
  })

  it('required blocks the form until something is chosen; reset restores the first values', async () => {
    const { page, close } = await open('radio-group', TAG)
    const check = () => page.evaluate(() => {
      const size = document.getElementById('size')
      return [size.checkValidity(), size.validity.valueMissing, document.getElementById('f').checkValidity()]
    })
    assert.deepEqual(await check(), [false, true, false])
    await page.locator('#size tobi-radio[value=m]').click()
    assert.deepEqual(await check(), [true, false, true])
    await page.locator('#plan tobi-radio[value=team]').click()
    await page.locator('#reset').click()
    assert.equal(await value(page, 'size'), '')
    assert.equal(await value(page, 'plan'), 'pro')
    // 정의 전에 스크립트가 넣은 값은 기본값이 아니다: reset은 마크업의 값(없음)으로 돌아간다
    assert.equal(await value(page, 'late'), '')
    assert.deepEqual(await state(page, 'plan'), ['free:false:-1', 'pro:true:0', 'team:false:-1'])
    // 페이지의 말로 바꾼다
    assert.equal(await page.evaluate(() => { const s = document.getElementById('size'); s.setCustomValidity('Pick a size'); return s.validationMessage }), 'Pick a size')
    await close()
  })

  it('a disabled fieldset turns the group off: no tab stop, no clicks, not submitted', async () => {
    const { page, close } = await open('radio-group', TAG)
    await page.evaluate(() => (document.getElementById('fs').disabled = true))
    assert.equal(await page.getAttribute('#ship', 'aria-disabled'), 'true')
    assert.deepEqual(await state(page, 'ship'), ['std:true:null', 'exp:false:null'])
    await page.locator('#ship tobi-radio[value=exp]').click({ force: true })
    assert.equal(await value(page, 'ship'), 'std')
    assert.deepEqual(await sent(page, '#f', 'ship'), [])
    await page.evaluate(() => (document.getElementById('fs').disabled = false))
    assert.deepEqual(await state(page, 'ship'), ['std:true:0', 'exp:false:-1'])
    await close()
  })

  it('follows radios added and removed later', async () => {
    const { page, close } = await open('radio-group', TAG)
    await page.evaluate(() => {
      const plan = document.getElementById('plan')
      const radio = document.createElement('tobi-radio')
      radio.setAttribute('value', 'org')
      radio.textContent = 'Organisation'
      plan.append(radio)
      plan.value = 'org'
      plan.querySelector('[value=free]').remove()
    })
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(r)))
    assert.deepEqual(await state(page, 'plan'), ['pro:false:-1', 'team:false:-1', 'org:true:0'])
    await close()
  })

  it('every radio is glass, and the dot stops moving with reduced motion', async () => {
    const { page, close } = await open('radio-group', TAG, { reducedMotion: 'reduce' })
    await page.waitForFunction(() => [...document.querySelectorAll('tobi-radio')].every((r) => r.shadowRoot.querySelector('.box').hasAttribute('data-tobiglass')), null, { timeout: 5000 })
    const info = await page.evaluate(() =>
      [...document.querySelectorAll('tobi-radio')].map((r) => {
        const box = r.shadowRoot.querySelector('.box')
        return [box.getAttribute('data-tobiglass'), getComputedStyle(box).transitionDuration]
      }),
    )
    for (const [mode, duration] of info) {
      assert.ok(['refract', 'frost', 'webgl'].includes(mode), `glass mode ${mode}`)
      assert.match(duration, /^0s(, 0s)*$/)
    }
    await close()
  })

  // 강제 색은 Chromium만 흉내 낸다
  if (ENGINE === 'chromium')
    it('draws with system colours when colours are forced', async () => {
      const { page, errors, close } = await open('radio-group', TAG, { forcedColors: 'active' })
      const border = await page.evaluate(() => getComputedStyle(document.querySelector('#size tobi-radio').shadowRoot.querySelector('.box')).borderTopStyle)
      assert.equal(border, 'solid')
      assert.deepEqual(errors, [])
      await close()
    })
})
