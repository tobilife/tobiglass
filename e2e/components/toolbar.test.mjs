import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
/** 초점이 `s`에 올 때까지 기다린다 (키를 누른 뒤 React와 UI SDK가 옮길 시간) */
const focusOn = (page, s) => page.waitForFunction((s) => document.activeElement?.matches(s) ?? false, s, { timeout: 5000 })
const isFocused = (page, s) => page.evaluate((s) => document.activeElement?.matches(s) ?? false, s)
const bg = (page, s) => page.evaluate((s) => getComputedStyle(document.querySelector(s)).backgroundColor, s)
/** 입력칸의 글쇠 자리를 끝으로 (Tab으로 들어오면 엔진마다 전체 선택이거나 처음이다) */
const toEnd = (page) => page.evaluate(() => {
  const input = document.querySelector('.f-q')
  input.setSelectionRange(input.value.length, input.value.length)
})
const sent = (page, name) => page.evaluate((n) => new FormData(document.querySelector('#f')).get(n), name)

describe(`Toolbar (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every control named (${colorScheme})`, async () => {
      const m = await mount('toolbar', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as named toolbars of buttons, toggles, a separator and a link', async () => {
    const m = await mount('toolbar')
    const tree = await m.page.locator('#text').ariaSnapshot()
    assert.match(tree, /- toolbar "Text formatting"/)
    assert.match(tree, /- button "Bold"/)
    assert.match(tree, /- button "Italic" \[pressed\]/)
    assert.match(tree, /- separator/)
    assert.match(tree, /- button "Redo" \[disabled\]/)
    assert.match(tree, /- link "Help"/)
    assert.match(await m.page.locator('#tools').ariaSnapshot(), /- toolbar "Drawing tools"/)
    assert.equal(await m.page.getAttribute('#tools', 'aria-orientation'), 'vertical')
    await m.close()
  })

  it('draws a glass capsule', async () => {
    const m = await mount('toolbar')
    await m.page.waitForFunction(() => document.querySelector('#text')?.hasAttribute('data-tobiglass'))
    await m.close()
  })

  it('takes one tab stop and moves with arrows, Home and End, past the separator', async () => {
    const m = await mount('toolbar')
    await tabTo(m.page, '.t-bold')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('ArrowRight')
    await focusOn(m.page, '.t-italic')
    await m.page.keyboard.press('ArrowRight')
    await focusOn(m.page, '.t-undo')
    assert.ok(await hasFocusRing(m.page))
    // 꺼진 단추에도 화살표로 간다 (이유를 읽을 수 있게)
    await m.page.keyboard.press('ArrowRight')
    await focusOn(m.page, '.t-redo')
    await m.page.keyboard.press('End')
    await focusOn(m.page, '.t-help')
    await m.page.keyboard.press('Home')
    await focusOn(m.page, '.t-bold')
    // 처음에서 왼쪽은 끝으로 돈다
    await m.page.keyboard.press('ArrowLeft')
    await focusOn(m.page, '.t-help')
    // Tab 한 번이면 막대를 떠난다
    await m.page.keyboard.press('Tab')
    await focusOn(m.page, '#tools [data-tobi=toolbar-item]')
    assert.equal(await isFocused(m.page, '#text *'), false)
    await m.close()
  })

  it('comes back to the item used last', async () => {
    const m = await mount('toolbar')
    await tabTo(m.page, '.t-bold')
    await m.page.keyboard.press('End')
    await focusOn(m.page, '.t-help')
    await m.page.keyboard.press('ArrowLeft')
    await focusOn(m.page, '.t-redo')
    await m.page.keyboard.press('ArrowLeft')
    await focusOn(m.page, '.t-undo')
    await m.page.keyboard.press('Tab')
    await focusOn(m.page, '.v-pen')
    await m.page.keyboard.press('Shift+Tab')
    await focusOn(m.page, '.t-undo')
    await m.close()
  })

  it('presses buttons and toggles from the keyboard, and not a disabled one', async () => {
    const m = await mount('toolbar')
    await tabTo(m.page, '.t-bold')
    assert.equal(await m.page.getAttribute('.t-bold', 'aria-pressed'), 'false')
    await m.page.keyboard.press('Space')
    await m.page.waitForFunction(() => document.querySelector('.t-bold').getAttribute('aria-pressed') === 'true')
    await m.page.keyboard.press('Enter')
    await m.page.waitForFunction(() => document.querySelector('.t-bold').getAttribute('aria-pressed') === 'false')
    await m.page.keyboard.press('ArrowRight')
    await m.page.keyboard.press('ArrowRight')
    await focusOn(m.page, '.t-undo')
    await m.page.keyboard.press('Enter')
    await m.page.waitForFunction(() => document.querySelector('#count').textContent === '1')
    await m.page.keyboard.press('Space')
    await m.page.waitForFunction(() => document.querySelector('#count').textContent === '2')
    await m.page.keyboard.press('ArrowRight')
    await focusOn(m.page, '.t-redo')
    await m.page.keyboard.press('Enter')
    await m.page.keyboard.press('Space')
    await m.page.click('.t-redo', { force: true })
    await m.page.waitForTimeout(150)
    assert.equal(await m.page.textContent('#count'), '2')
    await m.close()
  })

  it('fills a pressed toggle with colour, and a press by pointer toggles it', async () => {
    const m = await mount('toolbar')
    const off = await bg(m.page, '.t-bold')
    const on = await bg(m.page, '.t-italic')
    assert.notEqual(on, off)
    assert.notEqual(on, 'rgba(0, 0, 0, 0)')
    await m.page.click('.t-bold')
    await m.page.waitForFunction(() => document.querySelector('.t-bold').getAttribute('aria-pressed') === 'true')
    // 배경색은 전환으로 바뀐다: 끝난 값을 기다린다 (WebKit은 getAnimations에 다시 겨눈 전환을 빠뜨리기도 한다)
    await m.page.waitForFunction((on) => getComputedStyle(document.querySelector('.t-bold')).backgroundColor === on, on, { timeout: 5000 })
    await m.close()
  })

  it('runs a vertical toolbar with Up and Down only', async () => {
    const m = await mount('toolbar')
    await tabTo(m.page, '.v-pen')
    await m.page.keyboard.press('ArrowDown')
    await focusOn(m.page, '.v-eraser')
    await m.page.keyboard.press('ArrowRight')
    await m.page.waitForTimeout(100)
    assert.ok(await isFocused(m.page, '.v-eraser'), 'ArrowRight does not move a vertical toolbar')
    await m.page.keyboard.press('ArrowUp')
    await focusOn(m.page, '.v-pen')
    const [a, b] = [await rect(m.page, '.v-pen'), await rect(m.page, '.v-eraser')]
    assert.ok(b.top >= a.bottom - 1, 'stacked in a column')
    await m.close()
  })

  it('keeps a text field in the toolbar and the form: arrows leave it only from its end', async () => {
    const m = await mount('toolbar')
    assert.equal(await sent(m.page, 'q'), 'glass')
    await tabTo(m.page, '.f-q')
    assert.ok(await hasFocusRing(m.page))
    await toEnd(m.page)
    await m.page.keyboard.type('es')
    assert.equal(await sent(m.page, 'q'), 'glasses')
    await m.page.keyboard.press('ArrowLeft')
    assert.ok(await isFocused(m.page, '.f-q'), 'ArrowLeft moves the caret inside the field')
    await toEnd(m.page)
    await m.page.keyboard.press('ArrowRight')
    await focusOn(m.page, '.f-go')
    await m.page.keyboard.press('ArrowLeft')
    await focusOn(m.page, '.f-q')
    await m.close()
  })

  it('gives every item a 44 point target', async () => {
    const m = await mount('toolbar')
    for (const s of ['.t-bold', '.t-italic', '.t-undo', '.t-redo', '.t-help', '.v-pen', '.f-q', '.f-go']) {
      const r = await rect(m.page, s)
      assert.ok(r.width >= 44 && r.height >= 44, `${s} ${JSON.stringify(r)}`)
    }
    await m.close()
  })

  it('runs right to left: the first item on the right, ArrowLeft going forward', async () => {
    for (const [dir, side, forward] of [
      ['ltr', 'left', 'ArrowRight'],
      ['rtl', 'right', 'ArrowLeft'],
    ]) {
      const m = await mount('toolbar', { dir })
      assert.equal(await sideOf(m.page, '.t-bold', '.t-undo'), side, dir)
      await tabTo(m.page, '.t-bold')
      await m.page.keyboard.press(forward)
      await focusOn(m.page, '.t-italic')
      await m.close()
    }
  })

  it('stops the hover fade under reduced motion', async () => {
    const still = /^0s(, 0s)*$/
    const duration = (page) => page.evaluate(() => getComputedStyle(document.querySelector('.t-undo')).transitionDuration)
    const m = await mount('toolbar', { reducedMotion: 'reduce' })
    assert.match(await duration(m.page), still)
    await m.close()
    const n = await mount('toolbar', { reducedMotion: 'no-preference' })
    assert.doesNotMatch(await duration(n.page), still)
    await n.close()
  })

  if (ENGINE === 'chromium')
    it('marks a pressed toggle with the system highlight in forced colours', async () => {
      const m = await mount('toolbar', { forcedColors: 'active' })
      const [paint, highlight] = await m.page.evaluate(() => {
        const probe = document.createElement('span')
        probe.style.backgroundColor = 'Highlight'
        document.body.append(probe)
        return [getComputedStyle(document.querySelector('.t-italic')).backgroundColor, getComputedStyle(probe).backgroundColor]
      })
      assert.equal(paint, highlight)
      assert.notEqual(await bg(m.page, '.t-bold'), highlight)
      await m.close()
    })
})
