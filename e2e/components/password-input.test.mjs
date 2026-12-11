import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, styleOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const ROOT = '#pw [data-tobi=password-input]'
const INPUT = '#pw [data-tobi=password-input] input'
const TOGGLE = '#pw [data-tobi=password-input-toggle]'
const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const focused = (page, s) => page.evaluate((s) => document.activeElement === document.querySelector(s), s)

describe(`PasswordInput (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every control named (${colorScheme})`, async () => {
      const m = await mount('password-input', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a labelled field and a toggle button named by what it does', async () => {
    const m = await mount('password-input')
    const tree = await m.page.locator('#pw').ariaSnapshot()
    assert.match(tree, /- textbox "Password"[\s\S]*- button "Show password"/)
    assert.doesNotMatch(tree, /\[pressed\]/)
    assert.equal(await m.page.getAttribute(INPUT, 'type'), 'password')
    await m.close()
  })

  it('shows and hides the password from the keyboard, keeping focus on the toggle', async () => {
    const m = await mount('password-input')
    const { page } = m
    await tabTo(page, INPUT)
    await page.keyboard.type('hunter2')
    await page.keyboard.press('Tab')
    assert.ok(await focused(page, TOGGLE), 'the toggle is the next tab stop')
    assert.ok(await hasFocusRing(page))
    await page.keyboard.press('Space')
    assert.equal(await page.getAttribute(INPUT, 'type'), 'text')
    assert.match(await page.locator('#pw').ariaSnapshot(), /- button "Show password" \[pressed\]/)
    assert.ok(await focused(page, TOGGLE))
    await page.keyboard.press('Enter')
    assert.equal(await page.getAttribute(INPUT, 'type'), 'password')
    assert.equal(await page.getAttribute(TOGGLE, 'aria-pressed'), 'false')
    assert.equal(await page.inputValue(INPUT), 'hunter2')
    await m.close()
  })

  it('a click on the toggle shows the password and leaves the caret in the field', async () => {
    const m = await mount('password-input')
    const { page } = m
    await page.click(INPUT)
    await page.keyboard.type('abc')
    await page.click(TOGGLE)
    assert.equal(await page.getAttribute(INPUT, 'type'), 'text')
    assert.ok(await focused(page, INPUT), 'focus stays in the field')
    // Chromium과 WebKit은 형식을 바꾼 마우스 누름 뒤에 커서를 맨 앞으로 옮기고, UI SDK가 한 프레임 뒤에 되돌린다.
    // 사람이 다음 글자를 치기 전에 일어나는 일이므로 커서가 끝에 돌아오기를 기다린 뒤 친다(못 돌아오면 아래 값이 틀린다)
    await page.waitForFunction((s) => document.querySelector(s).selectionStart === 3, INPUT, { timeout: 1000 }).catch(() => {})
    await page.keyboard.type('d')
    assert.equal(await page.inputValue(INPUT), 'abcd')
    await m.close()
  })

  it('submits the password under its Field name, hidden again on submit', async () => {
    const m = await mount('password-input')
    const { page } = m
    await tabTo(page, INPUT)
    await page.keyboard.type('correct horse')
    await page.click(TOGGLE)
    assert.equal(await page.getAttribute(INPUT, 'type'), 'text')
    await page.keyboard.press('Enter')
    assert.equal(await page.textContent('#sent'), 'correct horse')
    assert.equal(await page.getAttribute(INPUT, 'type'), 'password')
    await m.close()
  })

  it('rings the whole well while the field has focus, and gives the toggle a 44 point target', async () => {
    const m = await mount('password-input')
    assert.equal(await styleOf(m.page, ROOT, 'box-shadow'), 'none')
    await tabTo(m.page, INPUT)
    assert.notEqual(await styleOf(m.page, ROOT, 'box-shadow'), 'none')
    const r = await rect(m.page, TOGGLE)
    assert.ok(r.width >= 44 && r.height >= 44, JSON.stringify(r))
    await m.close()
  })

  it('leaves a disabled field and its toggle out of the tab order', async () => {
    const m = await mount('password-input')
    const { page } = m
    assert.ok(await page.locator('#off input').isDisabled())
    await tabTo(page, '#form button[type=submit]')
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement?.closest('#off') ?? null), null)
    await m.close()
  })

  it('puts the toggle at the end of the field in the reading direction', async () => {
    for (const [dir, side] of [
      ['ltr', 'left'],
      ['rtl', 'right'],
    ]) {
      const m = await mount('password-input', { dir })
      assert.equal(await sideOf(m.page, INPUT, TOGGLE), side, dir)
      await m.close()
    }
  })

  it('stops its transitions for reduced motion', async () => {
    const moving = await mount('password-input')
    assert.match(await styleOf(moving.page, ROOT, 'transition-duration'), /[1-9]/)
    await moving.close()
    const still = await mount('password-input', { reducedMotion: 'reduce' })
    assert.doesNotMatch(await styleOf(still.page, ROOT, 'transition-duration'), /[1-9]/)
    assert.doesNotMatch(await styleOf(still.page, TOGGLE, 'transition-duration'), /[1-9]/)
    await still.close()
  })

  if (ENGINE === 'chromium')
    it('keeps a visible edge and focus outline in forced colours', async () => {
      const m = await mount('password-input', { forcedColors: 'active' })
      assert.notEqual(await styleOf(m.page, ROOT, 'border-top-style'), 'none')
      assert.equal(await styleOf(m.page, ROOT, 'outline-style'), 'none')
      await tabTo(m.page, INPUT)
      assert.equal(await styleOf(m.page, ROOT, 'outline-style'), 'solid')
      await m.close()
    })
})
