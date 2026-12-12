import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const INPUT = '[data-tobi=autocomplete]'
const LIST = '[data-tobi=autocomplete-list]'
const CITIES = ['Amsterdam', 'Berlin', 'Busan', 'Lisbon', 'Osaka', 'Seoul']

const field = (page) => page.getByRole('combobox', { name: 'City', exact: true })
const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const focusedInput = (page) => page.evaluate((s) => document.activeElement?.matches(s) ?? false, INPUT)
/** 보이는 제안들이 `names`가 될 때까지 */
const showsOnly = (page, names) =>
  page.waitForFunction(([s, n]) => JSON.stringify([...document.querySelectorAll(`${s} [role=option]`)].filter((o) => o.checkVisibility()).map((o) => o.textContent)) === JSON.stringify(n), [LIST, names], { timeout: 5000 })
/** 목록이 보인다 (닫히는 중은 뺀다) */
const opened = (page) =>
  page.waitForFunction(
    (s) => {
      const el = document.querySelector(s)
      return !!el && el.checkVisibility() && !el.hasAttribute('data-ending-style')
    },
    LIST,
    { timeout: 5000 },
  )
const closed = (page) =>
  page.waitForFunction(
    (s) => {
      const el = document.querySelector(s)
      return !el || !el.checkVisibility()
    },
    LIST,
    { timeout: 5000 },
  )
/** 칸의 aria-activedescendant가 가리키는 제안이 `name`이고 선택으로 읽힐 때까지 */
const highlighted = (page, name) =>
  page.waitForFunction(
    ([s, n]) => {
      const id = document.querySelector(s).getAttribute('aria-activedescendant')
      const option = id ? document.getElementById(id) : null
      return option?.textContent === n && option.getAttribute('aria-selected') === 'true' && option.hasAttribute('data-highlighted')
    },
    [INPUT, name],
    { timeout: 5000 },
  )
const valueIs = (page, text) => page.waitForFunction(([s, t]) => document.querySelector(s).value === t, [INPUT, text], { timeout: 5000 })
const outputIs = (page, id, text) => page.waitForFunction(([id, t]) => document.getElementById(id).textContent === t, [id, text], { timeout: 5000 })

describe(`Autocomplete (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with the field named (${colorScheme})`, async () => {
      const m = await mount('autocomplete', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a named combobox that opens a listbox of suggestions as you type', async () => {
    const m = await mount('autocomplete')
    const input = field(m.page)
    assert.equal(await input.getAttribute('aria-autocomplete'), 'list')
    assert.equal(await input.getAttribute('aria-expanded'), 'false')
    assert.equal(await m.page.getByRole('listbox').count(), 0)
    await tabTo(m.page, INPUT)
    await m.page.keyboard.type('er')
    await opened(m.page)
    assert.equal(await input.getAttribute('aria-expanded'), 'true')
    const controls = await input.getAttribute('aria-controls')
    assert.equal(await m.page.evaluate((id) => document.getElementById(id)?.getAttribute('role'), controls), 'listbox')
    const tree = await m.page.getByRole('listbox').ariaSnapshot()
    assert.match(tree, /- option "Amsterdam"[\s\S]*- option "Berlin"/)
    assert.doesNotMatch(tree, /Lisbon|Seoul/)
    await m.close()
  })

  it('narrows a glass list as you type and underlines the letters that match', async () => {
    const m = await mount('autocomplete')
    await tabTo(m.page, INPUT)
    await m.page.keyboard.type('er')
    await showsOnly(m.page, ['Amsterdam', 'Berlin'])
    await m.page.waitForFunction((s) => document.querySelector(s)?.hasAttribute('data-tobiglass'), LIST, { timeout: 5000 })
    await m.page.waitForFunction(
      (s) => JSON.stringify([...document.querySelectorAll(`${s} [role=option]`)].filter((o) => o.checkVisibility()).map((o) => [...o.querySelectorAll('mark')].map((k) => k.textContent).join('|'))) === '["er","er"]',
      LIST,
      { timeout: 5000 },
    )
    const line = await m.page.evaluate((s) => getComputedStyle(document.querySelector(`${s} mark`)).textDecorationLine, LIST)
    assert.match(line, /underline/)
    await m.page.keyboard.type('l')
    await showsOnly(m.page, ['Berlin'])
    await m.close()
  })

  it('fills the field with a suggestion picked by ArrowDown and Enter, keeping focus and not submitting', async () => {
    const m = await mount('autocomplete')
    const input = field(m.page)
    await tabTo(m.page, INPUT)
    await m.page.keyboard.type('er')
    await showsOnly(m.page, ['Amsterdam', 'Berlin'])
    // 치는 동안에는 아무것도 고르지 않는다: Enter는 친 글 그대로
    assert.ok(!(await input.getAttribute('aria-activedescendant')))
    await m.page.keyboard.press('ArrowDown')
    await highlighted(m.page, 'Amsterdam')
    await m.page.keyboard.press('ArrowDown')
    await highlighted(m.page, 'Berlin')
    await m.page.keyboard.press('Enter')
    await closed(m.page)
    await valueIs(m.page, 'Berlin')
    await outputIs(m.page, 'value', 'Berlin')
    assert.ok(await focusedInput(m.page))
    assert.equal(await m.page.textContent('#sent'), '')
    // 닫힌 뒤의 Enter는 폼을 보낸다
    await m.page.keyboard.press('Enter')
    await outputIs(m.page, 'sent', 'Berlin')
    await m.close()
  })

  it('keeps text that matches no suggestion: Escape closes the list and the form gets the text as typed', async () => {
    const m = await mount('autocomplete')
    await tabTo(m.page, INPUT)
    await m.page.keyboard.type('Atlantis')
    await m.page.getByText('No suggestions. Your text is kept.').waitFor({ timeout: 5000 })
    assert.equal(await m.page.getByRole('status').filter({ hasText: 'No suggestions. Your text is kept.' }).count(), 1)
    await m.page.keyboard.press('Escape')
    await closed(m.page)
    await valueIs(m.page, 'Atlantis')
    await outputIs(m.page, 'value', 'Atlantis')
    assert.ok(await focusedInput(m.page))
    await m.page.keyboard.press('Enter')
    await outputIs(m.page, 'sent', 'Atlantis')
    await m.close()
  })

  it('opens every suggestion with ArrowDown on an empty field, wraps with ArrowUp, and closes with Escape', async () => {
    const m = await mount('autocomplete')
    await tabTo(m.page, INPUT)
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('ArrowDown')
    await opened(m.page)
    await showsOnly(m.page, CITIES)
    await highlighted(m.page, 'Amsterdam')
    await m.page.keyboard.press('ArrowUp')
    await highlighted(m.page, 'Seoul')
    await m.page.keyboard.press('Escape')
    await closed(m.page)
    assert.ok(await focusedInput(m.page))
    // 고르지 않았으니 글은 그대로 비어 있다
    await valueIs(m.page, '')
    await m.close()
  })

  it('fills the field when a suggestion is clicked', async () => {
    const m = await mount('autocomplete')
    await field(m.page).click()
    await m.page.keyboard.type('sa')
    await showsOnly(m.page, ['Busan', 'Osaka'])
    await m.page.getByRole('option', { name: 'Osaka', exact: true }).click()
    await closed(m.page)
    await valueIs(m.page, 'Osaka')
    await outputIs(m.page, 'value', 'Osaka')
    assert.ok(await focusedInput(m.page))
    await m.close()
  })

  it('gives each suggestion a 44 point row', async () => {
    const m = await mount('autocomplete')
    await tabTo(m.page, INPUT)
    await m.page.keyboard.press('ArrowDown')
    await opened(m.page)
    // 목록판은 .88에서 커지며 열린다: 그려진 크기가 아니라 레이아웃 높이를 잰다
    assert.ok((await m.page.$eval(`${LIST} [role=option]`, (el) => el.offsetHeight)) >= 44)
    await m.close()
  })

  it('starts each suggestion on the reading side', async () => {
    for (const [dir, side] of [
      ['ltr', 'left'],
      ['rtl', 'right'],
    ]) {
      const m = await mount('autocomplete', { dir })
      await tabTo(m.page, INPUT)
      await m.page.keyboard.press('ArrowDown')
      await opened(m.page)
      assert.equal(await sideOf(m.page, `${LIST} [data-tobi=autocomplete-text]`, `${LIST} [role=option]`), side, dir)
      await m.close()
    }
  })

  it('only fades the list under reduced motion', async () => {
    const property = async (reducedMotion) => {
      const m = await mount('autocomplete', { reducedMotion })
      await tabTo(m.page, INPUT)
      await m.page.keyboard.press('ArrowDown')
      await opened(m.page)
      const value = await m.page.evaluate((s) => getComputedStyle(document.querySelector(s)).transitionProperty, LIST)
      await m.close()
      return value
    }
    assert.equal(await property('reduce'), 'opacity')
    assert.match(await property('no-preference'), /scale/)
  })

  if (ENGINE === 'chromium')
    it('marks the highlighted suggestion with the system highlight in forced colours', async () => {
      const m = await mount('autocomplete', { forcedColors: 'active' })
      await tabTo(m.page, INPUT)
      await m.page.keyboard.press('ArrowDown')
      await highlighted(m.page, 'Amsterdam')
      const highlight = await m.page.evaluate(() => {
        const probe = document.createElement('span')
        probe.style.backgroundColor = 'Highlight'
        document.body.append(probe)
        return getComputedStyle(probe).backgroundColor
      })
      await m.page.waitForFunction(([s, h]) => getComputedStyle(document.querySelector(`${s} [data-highlighted]`)).backgroundColor === h, [LIST, highlight], { timeout: 5000 })
      assert.equal(await m.page.evaluate((s) => getComputedStyle(document.querySelector(s)).borderTopStyle, LIST), 'solid')
      await m.close()
    })
})
