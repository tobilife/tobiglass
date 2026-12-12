import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const CONTROL = '[data-tobi=form-control]'
const input = (name) => `${CONTROL}[name=${name}]`

/** 칸의 aria-describedby가 가리키는 글들 */
const described = (page, name) =>
  page.evaluate(
    (s) =>
      (document.querySelector(s).getAttribute('aria-describedby') ?? '')
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent ?? `(missing ${id})`),
    input(name),
  )
/** 칸 아래 오류의 글. 없으면 null */
const errorOf = (page, name) =>
  page.evaluate((s) => document.querySelector(s).closest('[data-tobi=form-field]').querySelector('[data-slot=field-error]')?.textContent ?? null, input(name))
/** 기다리다 못 하면 칸의 상태를 함께 보인다 */
const state = (page, name) =>
  page.evaluate((s) => {
    const el = document.querySelector(s)
    const v = el.validity
    return JSON.stringify({
      value: el.value,
      focused: document.activeElement === el,
      active: document.activeElement?.outerHTML.slice(0, 80),
      invalid: el.getAttribute('aria-invalid'),
      validity: Object.fromEntries(['valueMissing', 'typeMismatch', 'tooShort', 'valid'].map((k) => [k, v[k]])),
      error: el.closest('[data-tobi=form-field]').querySelector('[data-slot=field-error]')?.textContent ?? null,
      field: el.closest('[data-tobi=form-field]').outerHTML.slice(0, 400),
    })
  }, input(name))
const errorIs = (page, name, text) =>
  page
    .waitForFunction(
      ([s, t]) => (document.querySelector(s).closest('[data-tobi=form-field]').querySelector('[data-slot=field-error]')?.textContent ?? null) === t,
      [input(name), text],
      { timeout: 5000 },
    )
    .catch(async (e) => {
      throw new Error(`error of ${name} never became ${JSON.stringify(text)}: ${await state(page, name)}`, { cause: e })
    })
const invalidIs = (page, name, value) => page.waitForFunction(([s, v]) => document.querySelector(s).getAttribute('aria-invalid') === v, [input(name), value], { timeout: 5000 })
const submit = (page) => page.getByRole('button', { name: 'Create account', exact: true }).click()
/** 브라우저의 invalid 이벤트가 풍선을 띄울 수 있었는가를 칸마다 적어 둔다 (Field가 포획 단계에서 막으면 true) */
const recordInvalid = (page) =>
  page.evaluate((s) => {
    window.__invalid = []
    for (const el of document.querySelectorAll(s)) el.addEventListener('invalid', (event) => window.__invalid.push([el.name, event.defaultPrevented]))
  }, CONTROL)

describe(`Form (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every field named (${colorScheme})`, async () => {
      const m = await mount('form', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('names each control by its label and describes it by its help text, with no errors yet', async () => {
    const m = await mount('form')
    assert.equal(await m.page.getByRole('textbox', { name: 'Email', exact: true }).count(), 1)
    assert.equal(await m.page.getByRole('textbox', { name: 'Nickname', exact: true }).count(), 1)
    assert.equal(await m.page.getByRole('textbox', { name: 'Invite code', exact: true }).count(), 1)
    assert.deepEqual(await described(m.page, 'email'), ['We only send receipts.'])
    for (const name of ['email', 'nickname', 'code']) {
      assert.equal(await m.page.locator(input(name)).getAttribute('aria-invalid'), null, name)
      assert.equal(await errorOf(m.page, name), null, name)
    }
    // 아직 보내지 않았으니 비어 있어도 잘못으로 읽지 않는다
    await m.page.locator(input('email')).fill('x')
    await m.page.locator(input('email')).fill('')
    assert.equal(await m.page.locator(input('email')).getAttribute('aria-invalid'), null)
    await m.close()
  })

  it('shows errors under the fields after a submit, in place of the browser bubble, and focuses the first', async () => {
    const m = await mount('form')
    await recordInvalid(m.page)
    await submit(m.page)
    await errorIs(m.page, 'email', 'Enter your email.')
    await invalidIs(m.page, 'email', 'true')
    await invalidIs(m.page, 'nickname', 'true')
    // 적어 두지 않은 문제에는 브라우저의 문장
    const nickname = await errorOf(m.page, 'nickname')
    assert.ok(nickname && nickname.length > 3, String(nickname))
    assert.notEqual(nickname, 'Enter your email.')
    assert.equal(await errorOf(m.page, 'code'), null)
    assert.equal(await m.page.locator(input('code')).getAttribute('aria-invalid'), null)
    assert.deepEqual(await described(m.page, 'email'), ['We only send receipts.', 'Enter your email.'])
    assert.deepEqual(await described(m.page, 'nickname'), [nickname])
    await m.page.waitForFunction((s) => document.activeElement?.matches(s), input('email'), { timeout: 5000 })
    const invalid = await m.page.evaluate(() => window.__invalid)
    assert.deepEqual(invalid, [
      ['email', true],
      ['nickname', true],
    ])
    assert.equal(await m.page.textContent('#sent'), '')
    await m.close()
  })

  it('keeps the message in step with the value once shown, and clears it when the value is fixed', async () => {
    const m = await mount('form')
    await submit(m.page)
    await errorIs(m.page, 'email', 'Enter your email.')
    await m.page.waitForFunction((s) => document.activeElement?.matches(s), input('email'), { timeout: 5000 }).catch(async (e) => {
      throw new Error(`email never took focus: ${await state(m.page, 'email')}`, { cause: e })
    })
    await m.page.keyboard.type('ada')
    await errorIs(m.page, 'email', 'Enter an email address, like ada@example.com.')
    await m.page.keyboard.type('@example.com')
    await errorIs(m.page, 'email', null)
    await invalidIs(m.page, 'email', null)
    assert.deepEqual(await described(m.page, 'email'), ['We only send receipts.'])
    await m.close()
  })

  it('submits once every field is valid', async () => {
    const m = await mount('form')
    await m.page.locator(input('email')).fill('ada@example.com')
    await m.page.locator(input('nickname')).fill('Ad')
    await submit(m.page)
    await m.page.waitForFunction(() => document.getElementById('sent').textContent === 'email=ada%40example.com&nickname=Ad&code=GLASS-1', null, { timeout: 5000 })
    assert.equal(await errorOf(m.page, 'email'), null)
    await m.close()
  })

  it('shows an error your code sets at once, and drops it when your code does', async () => {
    const m = await mount('form')
    await m.page.getByRole('button', { name: 'Check code', exact: true }).click()
    await errorIs(m.page, 'code', 'That code has been used.')
    await invalidIs(m.page, 'code', 'true')
    assert.deepEqual(await described(m.page, 'code'), ['That code has been used.'])
    // 다른 칸은 그대로
    assert.equal(await errorOf(m.page, 'email'), null)
    await m.page.locator(input('code')).fill('GLASS-2')
    await errorIs(m.page, 'code', null)
    await invalidIs(m.page, 'code', null)
    await m.close()
  })

  it('hides shown errors again when the form is reset', async () => {
    const m = await mount('form')
    await submit(m.page)
    await errorIs(m.page, 'email', 'Enter your email.')
    await m.page.getByRole('button', { name: 'Reset', exact: true }).click()
    await errorIs(m.page, 'email', null)
    await errorIs(m.page, 'nickname', null)
    await invalidIs(m.page, 'email', null)
    await invalidIs(m.page, 'nickname', null)
    await m.close()
  })

  it('draws a focus ring on the control reached by Tab, and a danger border once invalid', async () => {
    const m = await mount('form')
    await tabTo(m.page, input('email'))
    assert.ok(await hasFocusRing(m.page))
    const before = await m.page.evaluate((s) => getComputedStyle(document.querySelector(s)).borderTopColor, input('nickname'))
    await submit(m.page)
    await invalidIs(m.page, 'nickname', 'true')
    await m.page.waitForFunction(([s, b]) => getComputedStyle(document.querySelector(s)).borderTopColor !== b, [input('nickname'), before], { timeout: 5000 })
    await m.close()
  })

  it('starts labels and messages on the reading side', async () => {
    for (const [dir, side] of [
      ['ltr', 'left'],
      ['rtl', 'right'],
    ]) {
      const m = await mount('form', { dir })
      await submit(m.page)
      await errorIs(m.page, 'email', 'Enter your email.')
      const sides = await m.page.evaluate(() =>
        ['[data-slot=field-label]', '[data-slot=field-description]', '[data-slot=field-error]'].map((s) => {
          const el = document.querySelector(`[data-tobi=form-field] ${s}`)
          const range = document.createRange()
          range.selectNodeContents(el)
          const text = range.getBoundingClientRect()
          const box = el.getBoundingClientRect()
          return Math.abs(text.left - box.left) < Math.abs(box.right - text.right) ? 'left' : 'right'
        }),
      )
      assert.deepEqual(sides, [side, side, side], dir)
      await m.close()
    }
  })

  it('drops the border transition under reduced motion', async () => {
    const property = async (reducedMotion) => {
      const m = await mount('form', { reducedMotion })
      const value = await m.page.evaluate((s) => getComputedStyle(document.querySelector(s)).transitionProperty, CONTROL)
      await m.close()
      return value
    }
    assert.equal(await property('reduce'), 'none')
    assert.match(await property('no-preference'), /border-color/)
  })

  if (ENGINE === 'chromium')
    it('thickens the border of an invalid control in forced colours, where colour is gone', async () => {
      const m = await mount('form', { forcedColors: 'active' })
      await submit(m.page)
      await invalidIs(m.page, 'email', 'true')
      const width = (name) => m.page.evaluate((s) => getComputedStyle(document.querySelector(s)).borderTopWidth, input(name))
      assert.equal(await width('email'), '2px')
      assert.equal(await width('code'), '1px')
      await m.close()
    })
})
