import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'
import { clockProbe } from '../lib/clock.mjs'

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
  ).catch(async (error) => {
    // 다 열리지 않으면 어디서 멈췄는지 남긴다
    const state = await page.evaluate((s) => {
      const el = document.querySelector(s)
      if (!el) return { missing: true, dialogs: document.querySelectorAll('[role=alertdialog]').length, focus: document.activeElement?.outerHTML.slice(0, 80) }
      const cs = getComputedStyle(el)
      return { attrs: [...el.attributes].map((a) => a.name).filter((n) => n.startsWith('data-')), visible: el.checkVisibility(), opacity: cs.opacity, scale: cs.scale, translate: cs.translate, focus: document.activeElement?.outerHTML.slice(0, 80), running: document.getAnimations().map((a) => `${a.transitionProperty ?? a.animationName}:${a.playState}:${Math.round(a.currentTime ?? -1)}`) }
    }, s)
    // 문서 시계가 흐르는지도 남긴다: 멈췄으면 엔진이 그리기를 쉬고 있다
    state.clock = await clockProbe(page)
    throw new Error(`${s} never finished opening: ${JSON.stringify(state)}`, { cause: error })
  })
/** 다 닫혔다: 나가는 움직임까지 끝나 페이지에서 빠졌다 */
const closed = (page, s) => page.waitForFunction((s) => !document.querySelector(s), s, { timeout: 5000 })
const answered = (page, text) => page.waitForFunction((t) => document.querySelector('#answer').textContent === t, text, { timeout: 5000 })
const inside = (page, s) => page.evaluate((s) => document.querySelector(s).contains(document.activeElement), s)

describe(`AlertDialog (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with its triggers named (${colorScheme})`, async () => {
      const m = await mount('alert-dialog', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('opens from the keyboard as a modal alert dialog, named by its title and described by its message', async () => {
    const m = await mount('alert-dialog')
    await tabTo(m.page, '.t-delete')
    assert.equal(await m.page.getAttribute('.t-delete', 'aria-haspopup'), 'dialog')
    await m.page.keyboard.press('Enter')
    const dialog = m.page.getByRole('alertdialog', { name: 'Delete this draft?', exact: true })
    await dialog.waitFor()
    await opened(m.page, '.c-delete')
    assert.equal(await dialog.getAttribute('aria-modal'), 'true')
    const described = await m.page.evaluate(() => document.getElementById(document.querySelector('.c-delete').getAttribute('aria-describedby') ?? '')?.textContent)
    assert.equal(described, 'You can’t undo this.')
    assert.match(await dialog.ariaSnapshot(), /- alertdialog "Delete this draft\?"[\s\S]*- heading "Delete this draft\?"[\s\S]*- button "Cancel"[\s\S]*- button "Delete"/)
    await m.close()
  })

  it('starts on Cancel, the least destructive answer, with a visible ring, even when Cancel comes last', async () => {
    const m = await mount('alert-dialog')
    await tabTo(m.page, '.t-delete')
    await m.page.keyboard.press('Enter')
    await opened(m.page, '.c-delete')
    await focusOn(m.page, '.a-cancel')
    assert.ok(await hasFocusRing(m.page), 'ring on Cancel')
    await m.page.keyboard.press('Escape')
    await closed(m.page, '.c-delete')
    await focusOn(m.page, '.t-delete')
    await tabTo(m.page, '.t-save')
    await m.page.keyboard.press('Enter')
    await opened(m.page, '.c-save')
    // 세 번째 단추지만 초점은 Cancel에서 시작한다: 첫 단추(Save)였다면 Enter 한 번에 저장된다
    await focusOn(m.page, '.s-cancel')
    assert.ok(await hasFocusRing(m.page), 'ring on the last Cancel')
    await m.close()
  })

  it('keeps Tab inside, closes with Escape and gives focus back to its trigger', async () => {
    const m = await mount('alert-dialog')
    await tabTo(m.page, '.t-delete')
    await m.page.keyboard.press('Enter')
    await focusOn(m.page, '.a-cancel')
    await m.page.keyboard.press('Tab')
    await focusOn(m.page, '.a-delete')
    assert.ok(await hasFocusRing(m.page), 'ring on Delete')
    for (let i = 0; i < 3; i++) {
      await m.page.keyboard.press('Tab')
      assert.ok(await inside(m.page, '.c-delete'), `Tab ${i} stays inside`)
    }
    await m.page.keyboard.press('Shift+Tab')
    assert.ok(await inside(m.page, '.c-delete'), 'Shift+Tab stays inside')
    await m.page.keyboard.press('Escape')
    await closed(m.page, '.c-delete')
    await focusOn(m.page, '.t-delete')
    await answered(m.page, 'escape-key')
    await m.close()
  })

  it('answers with the button pressed, by key or by pointer', async () => {
    const m = await mount('alert-dialog')
    await tabTo(m.page, '.t-delete')
    await m.page.keyboard.press('Enter')
    await focusOn(m.page, '.a-cancel')
    await m.page.keyboard.press('Tab')
    await focusOn(m.page, '.a-delete')
    await m.page.keyboard.press('Enter')
    await closed(m.page, '.c-delete')
    await answered(m.page, 'delete')
    await focusOn(m.page, '.t-delete')
    await m.page.click('.t-save')
    await opened(m.page, '.c-save')
    await m.page.click('.s-discard')
    await closed(m.page, '.c-save')
    await answered(m.page, 'discard')
    await m.page.click('.t-delete')
    await opened(m.page, '.c-delete')
    await focusOn(m.page, '.a-cancel')
    await m.page.keyboard.press('Space')
    await closed(m.page, '.c-delete')
    await answered(m.page, 'cancel')
    await m.close()
  })

  it('ignores a press outside, keeps the page behind out of reach and still', async () => {
    const m = await mount('alert-dialog')
    const behind = await rect(m.page, '#behind')
    await m.page.click('.t-delete')
    await opened(m.page, '.c-delete')
    await m.page.mouse.click(behind.x + behind.width / 2, behind.y + behind.height / 2)
    await m.page.mouse.move(40, 600)
    await m.page.mouse.wheel(0, 600)
    await m.page.waitForTimeout(400)
    assert.equal(await m.page.locator('.c-delete').count(), 1, 'still open')
    assert.equal(await m.page.getAttribute('.c-delete', 'data-ending-style'), null, 'not closing')
    assert.equal(await m.page.textContent('#clicks'), '0', 'the button behind took no press')
    assert.equal(await m.page.evaluate(() => window.scrollY), 0, 'the page did not scroll')
    await m.page.keyboard.press('Escape')
    await closed(m.page, '.c-delete')
    // 닫힌 뒤에는 같은 휠이 페이지를 굴린다: 위의 0이 시험 받침 탓이 아니다
    await m.page.mouse.wheel(0, 600)
    await m.page.waitForFunction(() => window.scrollY > 0, null, { timeout: 5000 })
    await m.close()
  })

  it('draws the panel in glass with 44 point answers', async () => {
    const m = await mount('alert-dialog')
    await m.page.click('.t-save')
    await opened(m.page, '.c-save')
    await m.page.waitForFunction(() => document.querySelector('.c-save')?.hasAttribute('data-tobiglass'))
    for (const s of ['.s-save', '.s-discard', '.s-cancel']) {
      const r = await rect(m.page, s)
      assert.ok(r.height >= 44 && r.width >= 44, `${s} ${JSON.stringify(r)}`)
    }
    await m.close()
  })

  it('puts two answers side by side, mirrored right to left, and stacks three', async () => {
    for (const [dir, side] of [
      ['ltr', 'left'],
      ['rtl', 'right'],
    ]) {
      const m = await mount('alert-dialog', { dir })
      await m.page.click('.t-delete')
      await opened(m.page, '.c-delete')
      assert.equal(await sideOf(m.page, '.a-cancel', '.a-delete'), side, dir)
      const [a, b] = [await rect(m.page, '.a-cancel'), await rect(m.page, '.a-delete')]
      assert.ok(Math.abs(a.top - b.top) < 1, `${dir}: one row`)
      await m.page.keyboard.press('Escape')
      await closed(m.page, '.c-delete')
      await m.page.click('.t-save')
      await opened(m.page, '.c-save')
      const tops = []
      for (const s of ['.s-save', '.s-discard', '.s-cancel']) tops.push((await rect(m.page, s)).top)
      assert.ok(tops[0] < tops[1] && tops[1] < tops[2], `${dir}: stacked ${tops}`)
      await m.close()
    }
  })

  it('scales and slides in, and only fades under reduced motion', async () => {
    for (const [reducedMotion, moves] of [
      ['no-preference', true],
      ['reduce', false],
    ]) {
      const m = await mount('alert-dialog', { reducedMotion })
      await m.page.click('.t-delete')
      await opened(m.page, '.c-delete')
      const props = await m.page.evaluate(() => getComputedStyle(document.querySelector('.c-delete')).transitionProperty)
      assert.equal(/scale|translate/.test(props), moves, `${reducedMotion}: ${props}`)
      assert.match(props, /opacity/)
      await m.close()
    }
  })

  if (ENGINE === 'chromium')
    it('outlines its answers in forced colours, where their fills are dropped', async () => {
      const m = await mount('alert-dialog', { forcedColors: 'active' })
      await m.page.click('.t-delete')
      await opened(m.page, '.c-delete')
      for (const s of ['.a-cancel', '.a-delete']) assert.equal(await m.page.evaluate((s) => getComputedStyle(document.querySelector(s)).borderTopWidth, s), '1px', s)
      await m.close()
    })
})
