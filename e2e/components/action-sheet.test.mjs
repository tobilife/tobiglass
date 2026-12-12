import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const focusOn = (page, s) => page.waitForFunction((s) => document.activeElement?.matches(s) ?? false, s, { timeout: 5000 })
/** 다 열렸다: 보이고, 들어오는 움직임(투명도, 크기, 자리)까지 끝났다 */
const opened = (page, s) =>
  page.waitForFunction(
    (s) => {
      const el = document.querySelector(s)
      if (!el || !el.checkVisibility() || !el.hasAttribute('data-open') || el.hasAttribute('data-starting-style') || el.hasAttribute('data-ending-style')) return false
      const cs = getComputedStyle(el)
      return cs.opacity === '1' && ['none', '1'].includes(cs.scale) && ['none', '0px'].includes(cs.translate)
    },
    s,
    { timeout: 5000 },
  )
const closed = (page, s) => page.waitForFunction((s) => !document.querySelector(s), s, { timeout: 5000 })
const answered = (page, text) => page.waitForFunction((t) => document.querySelector('#answer').textContent === t, text, { timeout: 5000 })
const style = (page, s, p) => page.evaluate(([s, p]) => getComputedStyle(document.querySelector(s))[p], [s, p])
/** 키보드로 연다: 초점이 Cancel에서 시작한다 */
async function openByKeys(page) {
  // 닫힌 뒤에는 초점이 이미 트리거에 돌아와 있다
  if (!(await page.evaluate(() => document.activeElement?.matches('.t-photo') ?? false))) await tabTo(page, '.t-photo')
  await page.keyboard.press('Enter')
  await opened(page, '.c-photo')
  await focusOn(page, '.x-cancel')
}

describe(`ActionSheet (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with its trigger named (${colorScheme})`, async () => {
      const m = await mount('action-sheet', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('opens a modal dialog named by its title: the actions in one glass group, Cancel in another below', async () => {
    const m = await mount('action-sheet')
    await m.page.click('.t-photo')
    const dialog = m.page.getByRole('dialog', { name: 'Edit photo', exact: true })
    await dialog.waitFor()
    await opened(m.page, '.c-photo')
    assert.equal(await dialog.getAttribute('aria-modal'), 'true')
    assert.match(await dialog.ariaSnapshot(), /- heading "Edit photo"[\s\S]*- button "Share"[\s\S]*- button "Duplicate"[\s\S]*- button "Delete photo"[\s\S]*- button "Cancel"/)
    const parts = await m.page.evaluate(() => {
      const group = document.querySelector('[data-tobi=action-sheet-group]')
      const apart = document.querySelector('[data-tobi=action-sheet-cancel-group]')
      return { delete: group.contains(document.querySelector('.x-delete')), cancel: group.contains(document.querySelector('.x-cancel')), apart: apart.contains(document.querySelector('.x-cancel')) }
    })
    assert.deepEqual(parts, { delete: true, cancel: false, apart: true })
    await m.page.waitForFunction(() => [...document.querySelectorAll('[data-tobi=action-sheet-group],[data-tobi=action-sheet-cancel-group]')].every((el) => el.hasAttribute('data-tobiglass')))
    const group = await rect(m.page, '[data-tobi=action-sheet-group]')
    const apart = await rect(m.page, '[data-tobi=action-sheet-cancel-group]')
    assert.ok(apart.top - group.bottom >= 6, `a gap between the groups: ${group.bottom} ${apart.top}`)
    assert.notEqual(await style(m.page, '.x-delete', 'color'), await style(m.page, '.x-share', 'color'), 'the destructive action has its own colour')
    await m.close()
  })

  it('starts on Cancel; arrows, Home and End move through the actions, with a visible ring', async () => {
    const m = await mount('action-sheet')
    await openByKeys(m.page)
    assert.ok(await hasFocusRing(m.page), 'ring on Cancel')
    await m.page.keyboard.press('Home')
    await focusOn(m.page, '.x-share')
    assert.ok(await hasFocusRing(m.page), 'ring on Share')
    await m.page.keyboard.press('ArrowDown')
    await focusOn(m.page, '.x-duplicate')
    await m.page.keyboard.press('ArrowDown')
    await focusOn(m.page, '.x-delete')
    await m.page.keyboard.press('ArrowDown')
    await focusOn(m.page, '.x-cancel')
    await m.page.keyboard.press('ArrowDown')
    await focusOn(m.page, '.x-share')
    await m.page.keyboard.press('ArrowUp')
    await focusOn(m.page, '.x-cancel')
    await m.page.keyboard.press('ArrowUp')
    await focusOn(m.page, '.x-delete')
    await m.page.keyboard.press('End')
    await focusOn(m.page, '.x-cancel')
    // Tab도 같은 순서로 돌고 시트 밖으로 나가지 않는다
    await m.page.keyboard.press('Tab')
    assert.ok(await m.page.evaluate(() => document.querySelector('.c-photo').contains(document.activeElement)), 'Tab stays inside')
    await m.close()
  })

  it('answers with the action pressed, by key or by pointer, and gives focus back to the trigger', async () => {
    const m = await mount('action-sheet')
    await openByKeys(m.page)
    await m.page.keyboard.press('Home')
    await m.page.keyboard.press('ArrowDown')
    await focusOn(m.page, '.x-duplicate')
    await m.page.keyboard.press('Enter')
    await closed(m.page, '.c-photo')
    await answered(m.page, 'duplicate')
    await focusOn(m.page, '.t-photo')
    await m.page.click('.t-photo')
    await opened(m.page, '.c-photo')
    await m.page.click('.x-delete')
    await closed(m.page, '.c-photo')
    await answered(m.page, 'delete')
    await openByKeys(m.page)
    await m.page.keyboard.press('Space')
    await closed(m.page, '.c-photo')
    await answered(m.page, 'cancel')
    await m.close()
  })

  it('closes with Escape and with a press outside', async () => {
    const m = await mount('action-sheet')
    await openByKeys(m.page)
    await m.page.keyboard.press('Escape')
    await closed(m.page, '.c-photo')
    await answered(m.page, 'escape-key')
    await focusOn(m.page, '.t-photo')
    await m.page.click('.t-photo')
    await opened(m.page, '.c-photo')
    await m.page.mouse.click(320, 40)
    await closed(m.page, '.c-photo')
    await answered(m.page, 'outside-press')
    await m.close()
  })

  it('sits at the bottom, centred, with centred 44 point rows, left to right and right to left', async () => {
    for (const dir of ['ltr', 'rtl']) {
      const m = await mount('action-sheet', { dir })
      await m.page.click('.t-photo')
      await opened(m.page, '.c-photo')
      const sheet = await rect(m.page, '.c-photo')
      const width = await m.page.evaluate(() => document.documentElement.clientWidth)
      const height = await m.page.evaluate(() => window.innerHeight)
      assert.ok(Math.abs(sheet.bottom - height) < 1, `${dir}: at the bottom ${sheet.bottom}`)
      assert.ok(Math.abs(sheet.left - (width - sheet.right)) < 2, `${dir}: centred ${sheet.left} ${sheet.right}`)
      for (const s of ['.x-share', '.x-duplicate', '.x-delete', '.x-cancel']) {
        const r = await rect(m.page, s)
        assert.ok(r.height >= 44 && r.width >= 44, `${dir} ${s} ${JSON.stringify(r)}`)
        assert.equal(await style(m.page, s, 'textAlign'), 'center', `${dir} ${s}`)
      }
      // 화살표는 위아래라 방향과 상관없다
      await m.page.keyboard.press('Home')
      await focusOn(m.page, '.x-share')
      await m.page.keyboard.press('ArrowDown')
      await focusOn(m.page, '.x-duplicate')
      await m.close()
    }
  })

  it('slides up, and only fades under reduced motion', async () => {
    for (const [reducedMotion, moves] of [
      ['no-preference', true],
      ['reduce', false],
    ]) {
      const m = await mount('action-sheet', { reducedMotion })
      await m.page.click('.t-photo')
      await opened(m.page, '.c-photo')
      const props = await style(m.page, '.c-photo', 'transitionProperty')
      assert.equal(/translate|transform/.test(props), moves, `${reducedMotion}: ${props}`)
      assert.match(props, /opacity/)
      await m.close()
    }
  })

  if (ENGINE === 'chromium')
    it('draws the row lines as borders in forced colours, where shadows are dropped', async () => {
      for (const [forcedColors, width] of [
        ['none', '0px'],
        ['active', '1px'],
      ]) {
        const m = await mount('action-sheet', { forcedColors })
        await m.page.click('.t-photo')
        await opened(m.page, '.c-photo')
        assert.equal(await style(m.page, '.x-duplicate', 'borderTopWidth'), width, forcedColors)
        await m.close()
      }
    })
})
