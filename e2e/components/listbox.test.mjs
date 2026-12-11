import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
/** 초점 받은 줄의 글 */
const focused = (page) => page.evaluate(() => document.activeElement?.querySelector('[data-tobi=listbox-text]')?.textContent ?? '')
const focusIs = (page, text) => page.waitForFunction((t) => document.activeElement?.querySelector('[data-tobi=listbox-text]')?.textContent === t, text, { timeout: 5000 })
const shows = (page, s, text) => page.waitForFunction(([s, t]) => document.querySelector(s)?.textContent === t, [s, text], { timeout: 5000 })
/** 폼이 보낼 값들이 `values`가 될 때까지 기다린다 */
const sends = (page, form, name, values) =>
  page.waitForFunction(([f, n, v]) => JSON.stringify(new FormData(document.querySelector(f)).getAll(n)) === JSON.stringify(v), [form, name, values], { timeout: 5000 })
const option = (page, name) => page.getByRole('option', { name, exact: true })

describe(`Listbox (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every option and group named (${colorScheme})`, async () => {
      const m = await mount('listbox', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as named listboxes of options, with the selected and disabled ones marked', async () => {
    const m = await mount('listbox')
    assert.equal(await m.page.getByRole('listbox', { name: 'Fruit', exact: true }).count(), 1)
    assert.equal(await m.page.locator('#fruit').getByRole('option').count(), 5)
    assert.equal(await m.page.getByRole('option', { name: 'Apple', exact: true, selected: true }).count(), 1)
    assert.equal(await m.page.getByRole('option', { name: 'Banana', exact: true, selected: true }).count(), 0)
    assert.equal(await m.page.getByRole('option', { name: 'Cherry', exact: true, disabled: true }).count(), 1)
    assert.equal(await m.page.getAttribute('#toppings', 'aria-multiselectable'), 'true')
    assert.equal(await m.page.getByRole('group', { name: 'Classic', exact: true }).count(), 1)
    await m.close()
  })

  it('selects one by arrow keys, skipping the disabled one, with Home, End and typing, and submits it', async () => {
    const m = await mount('listbox')
    await tabTo(m.page, '#fruit [role=option]')
    assert.equal(await focused(m.page), 'Apple')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('ArrowDown')
    await focusIs(m.page, 'Banana')
    await shows(m.page, '#value', 'banana')
    await sends(m.page, '#f', 'fruit', ['banana'])
    await m.page.keyboard.press('ArrowDown')
    await focusIs(m.page, 'Date')
    await sends(m.page, '#f', 'fruit', ['date'])
    await m.page.keyboard.press('End')
    await focusIs(m.page, 'Elderberry')
    await m.page.keyboard.press('Home')
    await focusIs(m.page, 'Apple')
    await sends(m.page, '#f', 'fruit', ['apple'])
    await m.page.keyboard.press('e')
    await focusIs(m.page, 'Elderberry')
    await shows(m.page, '#value', 'elderberry')
    assert.equal(await option(m.page, 'Elderberry').getAttribute('aria-selected'), 'true')
    // 탭 자리는 하나: Tab이면 목록을 떠난다
    await m.page.keyboard.press('Tab')
    assert.equal(await m.page.evaluate(() => !!document.activeElement?.closest('#fruit')), false)
    await m.close()
  })

  it('toggles several with Space and submits each under the name', async () => {
    const m = await mount('listbox')
    await tabTo(m.page, '#toppings [role=option]')
    assert.equal(await focused(m.page), 'Cheese')
    await m.page.keyboard.press('ArrowDown')
    await focusIs(m.page, 'Ham')
    // 여럿 고르기는 화살표로 고르지 않는다
    assert.equal(await option(m.page, 'Ham').getAttribute('aria-selected'), 'false')
    await m.page.keyboard.press('Space')
    await sends(m.page, '#m', 'toppings', ['cheese', 'ham'])
    assert.equal(await option(m.page, 'Ham').getAttribute('aria-selected'), 'true')
    await m.page.keyboard.press('ArrowDown')
    await focusIs(m.page, 'Olives')
    await m.page.keyboard.press('Space')
    await sends(m.page, '#m', 'toppings', ['cheese', 'ham', 'olives'])
    await m.page.keyboard.press('Space')
    await sends(m.page, '#m', 'toppings', ['cheese', 'ham'])
    await m.close()
  })

  it('selects by pointer on a 44 point row with a check, and ignores the disabled one', async () => {
    const m = await mount('listbox')
    const row = await rect(m.page, '#fruit [role=option]:nth-child(5)')
    assert.ok(row.height >= 44, JSON.stringify(row))
    await m.page.mouse.click(row.left + row.width / 2, row.top + row.height / 2)
    await shows(m.page, '#value', 'elderberry')
    await sends(m.page, '#f', 'fruit', ['elderberry'])
    assert.equal(await m.page.locator('#fruit [role=option]:nth-child(5) [data-tobi=listbox-check]').count(), 1)
    assert.equal(await m.page.locator('#fruit [data-tobi=listbox-check]').count(), 1)
    const cherry = await rect(m.page, '#fruit [role=option]:nth-child(3)')
    await m.page.mouse.click(cherry.left + cherry.width / 2, cherry.top + cherry.height / 2)
    await m.page.waitForTimeout(200)
    assert.equal(await option(m.page, 'Cherry').getAttribute('aria-selected'), 'false')
    assert.equal(await m.page.textContent('#value'), 'elderberry')
    await m.close()
  })

  it('draws the glass one as glass and the others as wells', async () => {
    const m = await mount('listbox')
    await m.page.waitForFunction(() => document.querySelector('#sort')?.hasAttribute('data-tobiglass'), null, { timeout: 5000 })
    assert.equal(await m.page.evaluate(() => document.querySelector('#fruit').hasAttribute('data-tobiglass')), false)
    const border = (s) => m.page.evaluate((s) => getComputedStyle(document.querySelector(s)).borderTopColor, s)
    assert.notEqual(await border('#fruit'), await border('#sort'))
    await m.close()
  })

  it('runs right to left: the check sits at the end of the row', async () => {
    for (const [dir, side] of [
      ['ltr', 'right'],
      ['rtl', 'left'],
    ]) {
      const m = await mount('listbox', { dir })
      assert.equal(await sideOf(m.page, '#fruit [aria-selected=true] [data-tobi=listbox-check]', '#fruit [aria-selected=true] [data-tobi=listbox-text]'), side, dir)
      await m.close()
    }
  })

  if (ENGINE === 'chromium')
    it('paints the selected option in the system highlight in forced colours', async () => {
      const m = await mount('listbox', { forcedColors: 'active' })
      const [selected, other, highlight] = await m.page.evaluate(() => {
        const probe = document.createElement('span')
        probe.style.backgroundColor = 'Highlight'
        document.body.append(probe)
        const bg = (s) => getComputedStyle(document.querySelector(s)).backgroundColor
        return [bg('#fruit [role=option]:nth-child(1)'), bg('#fruit [role=option]:nth-child(2)'), getComputedStyle(probe).backgroundColor]
      })
      assert.equal(selected, highlight)
      assert.notEqual(other, highlight)
      await m.close()
    })
})
