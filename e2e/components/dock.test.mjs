import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const focusOn = (page, s) => page.waitForFunction((s) => document.activeElement?.matches(s) ?? false, s, { timeout: 5000 })
const grown = (page, s) => page.evaluate((s) => parseFloat(document.querySelector(s).style.getPropertyValue('--_m') || '1'), s)
const center = async (page, s) => {
  const r = await rect(page, s)
  return [r.left + r.width / 2, r.top + r.height / 2]
}

describe(`Dock (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every item named (${colorScheme})`, async () => {
      const m = await mount('dock', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a named toolbar of app buttons, with state and badge in each name', async () => {
    const m = await mount('dock')
    const tree = await m.page.locator('#apps').ariaSnapshot()
    assert.match(tree, /- toolbar "Apps"/)
    assert.match(tree, /- button "Mail, open, 3"/)
    assert.match(tree, /- button "Notes"/)
    assert.match(tree, /- separator/)
    assert.match(tree, /- button "Trash" \[disabled\]/)
    assert.doesNotMatch(tree, /- text/, 'labels and badges stay out of the tree')
    await m.close()
  })

  it('draws a glass shelf', async () => {
    const m = await mount('dock')
    await m.page.waitForFunction(() => document.querySelector('#apps')?.hasAttribute('data-tobiglass'))
    await m.close()
  })

  it('takes one tab stop, moves with arrows, Home and End, and opens an app', async () => {
    const m = await mount('dock')
    await tabTo(m.page, '.d-mail')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('ArrowRight')
    await focusOn(m.page, '.d-notes')
    await m.page.keyboard.press('End')
    await focusOn(m.page, '.d-trash')
    await m.page.keyboard.press('Home')
    await focusOn(m.page, '.d-mail')
    await m.page.keyboard.press('ArrowRight')
    await m.page.keyboard.press('ArrowRight')
    await focusOn(m.page, '.d-maps')
    await m.page.keyboard.press('Enter')
    await m.page.waitForFunction(() => document.querySelector('#opened').textContent === 'Maps')
    await m.page.keyboard.press('ArrowRight')
    await focusOn(m.page, '.d-trash')
    await m.page.keyboard.press('Enter')
    await m.page.waitForTimeout(150)
    assert.equal(await m.page.textContent('#opened'), 'Maps', 'a disabled app does not open')
    await m.page.keyboard.press('Tab')
    await focusOn(m.page, '#side [data-tobi=dock-item]')
    await m.close()
  })

  it('shows an item’s name above it while it has focus', async () => {
    const m = await mount('dock')
    const opacity = () => m.page.evaluate(() => getComputedStyle(document.querySelector('.d-notes [data-slot=dock-label]')).opacity)
    assert.equal(await opacity(), '0')
    await tabTo(m.page, '.d-mail')
    await m.page.keyboard.press('ArrowRight')
    await focusOn(m.page, '.d-notes')
    assert.equal(await opacity(), '1')
    const [label, item] = [await rect(m.page, '.d-notes [data-slot=dock-label]'), await rect(m.page, '.d-notes')]
    assert.ok(label.bottom <= item.top, 'the name sits above the item')
    await m.close()
  })

  it('grows the item under the mouse and its neighbours less, then settles', async () => {
    const m = await mount('dock')
    const [x, y] = await center(m.page, '.d-notes')
    await m.page.mouse.move(x, y + 30)
    await m.page.mouse.move(x, y, { steps: 4 })
    await m.page.waitForFunction(() => parseFloat(document.querySelector('.d-notes').style.getPropertyValue('--_m') || '1') > 1.3)
    const [notes, mail, trash] = [await grown(m.page, '.d-notes'), await grown(m.page, '.d-mail'), await grown(m.page, '.d-trash')]
    assert.ok(notes > mail && mail > 1, `${notes} ${mail}`)
    assert.ok(trash < mail, `${trash} ${mail}`)
    await m.page.mouse.move(x, y + 300)
    await m.page.waitForFunction(() => !document.querySelector('.d-notes').style.getPropertyValue('--_m'))
    await m.close()
  })

  it('does not grow under reduced motion or when magnify is off', async () => {
    const m = await mount('dock', { reducedMotion: 'reduce' })
    const [x, y] = await center(m.page, '.d-notes')
    await m.page.mouse.move(x, y, { steps: 4 })
    await m.page.waitForTimeout(150)
    assert.equal(await grown(m.page, '.d-notes'), 1)
    const [sx, sy] = await center(m.page, '.s-home')
    await m.page.mouse.move(sx, sy, { steps: 4 })
    await m.page.waitForTimeout(150)
    assert.equal(await grown(m.page, '.s-home'), 1)
    await m.close()
  })

  it('stands a vertical dock on its side, moving with Up and Down', async () => {
    const m = await mount('dock')
    assert.equal(await m.page.getAttribute('#side', 'aria-orientation'), 'vertical')
    const [a, b] = [await rect(m.page, '.s-home'), await rect(m.page, '.s-docs')]
    assert.ok(b.top >= a.bottom - 1, 'stacked')
    await tabTo(m.page, '.s-home')
    await m.page.keyboard.press('ArrowDown')
    await focusOn(m.page, '.s-docs')
    await m.close()
  })

  it('gives every item a 44 point target', async () => {
    const m = await mount('dock')
    for (const s of ['.d-mail', '.d-notes', '.d-maps', '.d-trash', '.s-home', '.s-docs']) {
      const r = await rect(m.page, s)
      assert.ok(r.width >= 44 && r.height >= 44, `${s} ${JSON.stringify(r)}`)
    }
    await m.close()
  })

  it('runs right to left: the first app on the right, ArrowLeft going forward', async () => {
    for (const [dir, side, forward] of [
      ['ltr', 'left', 'ArrowRight'],
      ['rtl', 'right', 'ArrowLeft'],
    ]) {
      const m = await mount('dock', { dir })
      assert.equal(await sideOf(m.page, '.d-mail', '.d-notes'), side, dir)
      await tabTo(m.page, '.d-mail')
      await m.page.keyboard.press(forward)
      await focusOn(m.page, '.d-notes')
      await m.close()
    }
  })

  it('stops the grow easing under reduced motion', async () => {
    const still = /^0s(, 0s)*$/
    const duration = (page) => page.evaluate(() => getComputedStyle(document.querySelector('.d-notes')).transitionDuration)
    const m = await mount('dock', { reducedMotion: 'reduce' })
    assert.match(await duration(m.page), still)
    await m.close()
  })

  if (ENGINE === 'chromium')
    it('marks badges with the system highlight in forced colours', async () => {
      const m = await mount('dock', { forcedColors: 'active' })
      const [paint, highlight] = await m.page.evaluate(() => {
        const probe = document.createElement('span')
        probe.style.backgroundColor = 'Highlight'
        document.body.append(probe)
        return [getComputedStyle(document.querySelector('.d-mail [data-slot=dock-badge]')).backgroundColor, getComputedStyle(probe).backgroundColor]
      })
      assert.equal(paint, highlight)
      await m.close()
    })
})
