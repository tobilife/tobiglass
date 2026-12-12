import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const WELL = '[data-tobi=multi-select]'
const INPUT = '[data-tobi=multi-select-input]'
const CHIP = '[data-tobi=multi-select-chip]'
const LIST = '[data-tobi=multi-select-list]'

const field = (page) => page.getByRole('combobox', { name: 'Toppings', exact: true })
const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const focused = (page, s) => page.waitForFunction((s) => document.activeElement?.matches(s) ?? false, s, { timeout: 5000 })
/** 알약들의 이름이 `names`가 될 때까지 */
const chipsAre = (page, names) =>
  page.waitForFunction(([s, n]) => JSON.stringify([...document.querySelectorAll(s)].map((c) => c.getAttribute('aria-label'))) === JSON.stringify(n), [CHIP, names], { timeout: 5000 })
/** 폼이 보낼 값들이 `values`가 될 때까지 */
const formIs = (page, values) =>
  page.waitForFunction((v) => JSON.stringify(new FormData(document.getElementById('f')).getAll('toppings')) === JSON.stringify(v), values, { timeout: 5000 })
const outputIs = (page, text) => page.waitForFunction((t) => document.getElementById('value').textContent === t, text, { timeout: 5000 })
const opened = (page) =>
  page.waitForFunction(
    (s) => {
      const el = document.querySelector(s)
      return !!el && el.checkVisibility() && !el.hasAttribute('data-ending-style')
    },
    LIST,
    { timeout: 5000 },
  )
const highlighted = (page, name) =>
  page.waitForFunction(
    ([s, n]) => {
      const id = document.querySelector(s).getAttribute('aria-activedescendant')
      return (id ? document.getElementById(id) : null)?.textContent === n
    },
    [INPUT, name],
    { timeout: 5000 },
  )
const visibleOptions = (page, names) =>
  page.waitForFunction(([s, n]) => JSON.stringify([...document.querySelectorAll(`${s} [role=option]`)].filter((o) => o.checkVisibility()).map((o) => o.textContent)) === JSON.stringify(n), [LIST, names], { timeout: 5000 })

describe(`MultiSelect (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every control named (${colorScheme})`, async () => {
      const m = await mount('multi-select', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a toolbar of named chips with remove buttons around a combobox, and submits one value per chip', async () => {
    const m = await mount('multi-select')
    const tree = await m.page.getByRole('toolbar', { name: 'Toppings', exact: true }).ariaSnapshot()
    assert.match(tree, /- group "Cheese"[\s\S]*- button "Remove Cheese"[\s\S]*- combobox "Toppings"/)
    assert.equal(await field(m.page).getAttribute('aria-expanded'), 'false')
    await formIs(m.page, ['cheese'])
    await m.close()
  })

  it('opens a glass list with a check on chosen rows, and Enter adds a value while the list stays open', async () => {
    const m = await mount('multi-select')
    await tabTo(m.page, INPUT)
    // 초점 링은 우물 전체에
    await m.page.waitForFunction((s) => !['none', ''].includes(getComputedStyle(document.querySelector(s)).boxShadow), WELL, { timeout: 5000 })
    await m.page.keyboard.press('ArrowDown')
    await opened(m.page)
    await m.page.waitForFunction((s) => document.querySelector(s)?.hasAttribute('data-tobiglass'), LIST, { timeout: 5000 })
    assert.equal(await m.page.getByRole('listbox').getAttribute('aria-multiselectable'), 'true')
    const cheese = m.page.getByRole('option', { name: 'Cheese', exact: true })
    assert.equal(await cheese.getAttribute('aria-selected'), 'true')
    assert.equal(await cheese.locator('svg').count(), 1)
    assert.equal(await m.page.getByRole('option', { name: 'Ham', exact: true }).locator('[data-slot$=item-indicator]').count(), 0)
    await highlighted(m.page, 'Cheese')
    await m.page.keyboard.press('ArrowDown')
    await highlighted(m.page, 'Ham')
    await m.page.keyboard.press('Enter')
    await chipsAre(m.page, ['Cheese', 'Ham'])
    await formIs(m.page, ['cheese', 'ham'])
    await outputIs(m.page, 'cheese,ham')
    await opened(m.page)
    assert.equal(await m.page.getByRole('option', { name: 'Ham', exact: true }).locator('[data-slot$=item-indicator]').count(), 1)
    await focused(m.page, INPUT)
    await m.close()
  })

  it('filters by typed text, adds the match, and clears the text for the next one', async () => {
    const m = await mount('multi-select')
    await tabTo(m.page, INPUT)
    await m.page.keyboard.type('ol')
    await visibleOptions(m.page, ['Olives'])
    await m.page.keyboard.press('ArrowDown')
    await highlighted(m.page, 'Olives')
    await m.page.keyboard.press('Enter')
    await chipsAre(m.page, ['Cheese', 'Olives'])
    await m.page.waitForFunction((s) => document.querySelector(s).value === '', INPUT, { timeout: 5000 })
    await m.page.keyboard.type('zzz')
    await m.page.getByText('No topping found').waitFor({ timeout: 5000 })
    await m.close()
  })

  it('removes the last chip with Backspace in an empty field', async () => {
    const m = await mount('multi-select')
    await tabTo(m.page, INPUT)
    await m.page.keyboard.press('Backspace')
    await chipsAre(m.page, [])
    await formIs(m.page, [])
    await outputIs(m.page, '')
    await m.close()
  })

  it('moves between chips with the arrows, shows a ring on the chip, and Delete removes it and focuses its neighbour', async () => {
    const m = await mount('multi-select')
    await tabTo(m.page, INPUT)
    await m.page.keyboard.press('ArrowDown')
    await opened(m.page)
    await m.page.getByRole('option', { name: 'Olives', exact: true }).click()
    await m.page.getByRole('option', { name: 'Basil', exact: true }).click()
    await chipsAre(m.page, ['Cheese', 'Olives', 'Basil'])
    await m.page.keyboard.press('Escape')
    await m.page.keyboard.press('ArrowLeft')
    await focused(m.page, `${CHIP}[aria-label=Basil]`)
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('ArrowLeft')
    await focused(m.page, `${CHIP}[aria-label=Olives]`)
    await m.page.keyboard.press('Delete')
    await chipsAre(m.page, ['Cheese', 'Basil'])
    await focused(m.page, `${CHIP}[aria-label=Cheese]`)
    await formIs(m.page, ['cheese', 'basil'])
    await m.page.keyboard.press('ArrowRight')
    await focused(m.page, `${CHIP}[aria-label=Basil]`)
    await m.page.keyboard.press('ArrowRight')
    await focused(m.page, INPUT)
    await m.close()
  })

  it('removes a chip with its × button, which has a 44 point target, and keeps focus in the field', async () => {
    const m = await mount('multi-select')
    const remove = m.page.getByRole('button', { name: 'Remove Cheese', exact: true })
    // 보이는 ×는 작아도 누르는 자리는 44pt
    const hit = await remove.evaluate((el) => {
      const r = el.getBoundingClientRect()
      const before = getComputedStyle(el, '::before')
      return { width: r.width - parseFloat(before.left) - parseFloat(before.right), height: r.height - parseFloat(before.top) - parseFloat(before.bottom), visible: r.width }
    })
    assert.ok(hit.width >= 44 && hit.height >= 44, JSON.stringify(hit))
    assert.ok(hit.visible < 44)
    await remove.click()
    await chipsAre(m.page, [])
    await formIs(m.page, [])
    await focused(m.page, INPUT)
    await m.close()
  })

  it('takes a value away when its chosen row is clicked again', async () => {
    const m = await mount('multi-select')
    await field(m.page).click()
    await m.page.keyboard.press('ArrowDown')
    await opened(m.page)
    await m.page.getByRole('option', { name: 'Cheese', exact: true }).click()
    await chipsAre(m.page, [])
    await formIs(m.page, [])
    assert.equal(await m.page.getByRole('option', { name: 'Cheese', exact: true }).getAttribute('aria-selected'), 'false')
    await m.close()
  })

  it('gives each row a 44 point height', async () => {
    const m = await mount('multi-select')
    await tabTo(m.page, INPUT)
    await m.page.keyboard.press('ArrowDown')
    await opened(m.page)
    // 목록판은 .88에서 커지며 열린다: 그려진 크기가 아니라 레이아웃 높이를 잰다
    assert.ok((await m.page.$eval(`${LIST} [role=option]`, (el) => el.offsetHeight)) >= 44)
    await m.close()
  })

  it('puts the chips before the field and the × at the end of each chip, in the reading direction', async () => {
    for (const [dir, side] of [
      ['ltr', 'left'],
      ['rtl', 'right'],
    ]) {
      const m = await mount('multi-select', { dir })
      assert.equal(await sideOf(m.page, CHIP, INPUT), side, dir)
      assert.equal(await sideOf(m.page, CHIP, '[data-tobi=multi-select-remove]'), side, dir)
      await m.close()
    }
  })

  it('only fades the list and drops the chip spring under reduced motion', async () => {
    const styles = async (reducedMotion) => {
      const m = await mount('multi-select', { reducedMotion })
      await tabTo(m.page, INPUT)
      await m.page.keyboard.press('ArrowDown')
      await opened(m.page)
      const value = await m.page.evaluate(([l, c]) => [getComputedStyle(document.querySelector(l)).transitionProperty, getComputedStyle(document.querySelector(c)).transitionProperty], [LIST, CHIP])
      await m.close()
      return value
    }
    const [list, chip] = await styles('reduce')
    assert.equal(list, 'opacity')
    assert.equal(chip, 'none')
    const [moving, spring] = await styles('no-preference')
    assert.match(moving, /scale/)
    assert.match(spring, /scale/)
  })

  if (ENGINE === 'chromium')
    it('outlines each chip in forced colours', async () => {
      const style = async (forcedColors) => {
        const m = await mount('multi-select', { forcedColors })
        const value = await m.page.evaluate((s) => getComputedStyle(document.querySelector(s)).borderTopStyle, CHIP)
        await m.close()
        return value
      }
      assert.equal(await style('active'), 'solid')
      assert.equal(await style('none'), 'none')
    })
})
