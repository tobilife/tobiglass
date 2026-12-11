import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

/** 글이 `text`인 항목의 줄(label). 페이지 안에서 부른다: window.row로 심어 둔다 */
const FIND = () => {
  window.row = (t) => [...document.querySelectorAll('#files [data-slot=tree-label]')].find((l) => l.textContent === t)
}
const labelRect = (page, text) => page.evaluate((t) => window.row(t).getBoundingClientRect().toJSON(), text)
const chevronRect = (page, text) => page.evaluate((t) => window.row(t).querySelector('[data-tobi=tree-chevron]').getBoundingClientRect().toJSON(), text)
const itemAttr = (page, text, name) => page.evaluate(([t, n]) => window.row(t).closest('[role=treeitem]').getAttribute(n), [text, name])
/** 항목의 속성이 `value`가 될 때까지 기다린다 (UI SDK가 다시 그린 뒤) */
const attrIs = (page, text, name, value) =>
  page.waitForFunction(([t, n, v]) => window.row(t)?.closest('[role=treeitem]')?.getAttribute(n) === v, [text, name, value], { timeout: 5000 })
/** 픽스처를 열고 찾기 도우미를 심는다 */
const open = async (options) => {
  const m = await mount('tree', options)
  await m.page.evaluate(FIND)
  return m
}
/** 초점 받은 항목의 글 */
const focused = (page) => page.evaluate(() => document.activeElement?.querySelector(':scope > [data-slot=tree-label]')?.textContent ?? '')
const focusIs = (page, text) => page.waitForFunction((t) => document.activeElement?.querySelector(':scope > [data-slot=tree-label]')?.textContent === t, text, { timeout: 5000 })
const shows = (page, s, text) => page.waitForFunction(([s, t]) => document.querySelector(s)?.textContent === t, [s, text], { timeout: 5000 })

describe(`Tree (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every item named (${colorScheme})`, async () => {
      const m = await open({ colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as a named tree of items with levels, and expanded state on branches only', async () => {
    const m = await open()
    const tree = await m.page.locator('#files').ariaSnapshot()
    assert.match(tree, /- tree "Files"/)
    assert.match(tree, /- treeitem "src"[^\n]*\[expanded\]/)
    assert.equal(await m.page.getByRole('treeitem', { name: 'components', exact: true }).getAttribute('aria-level'), '2')
    assert.equal(await m.page.getByRole('treeitem', { name: 'README.md', exact: true }).getAttribute('aria-level'), '1')
    assert.equal(await itemAttr(m.page, 'docs', 'aria-expanded'), 'false')
    assert.equal(await itemAttr(m.page, 'README.md', 'aria-expanded'), null)
    // 접힌 가지의 아이는 페이지에 없다
    assert.equal(await m.page.getByRole('treeitem', { name: 'guide.md' }).count(), 0)
    // 자료로 그린 나무도 같은 항목이 된다
    assert.equal(await m.page.getByRole('treeitem', { name: 'Install', exact: true }).getAttribute('aria-level'), '2')
    await m.close()
  })

  it('moves, expands and collapses with arrow keys, Home, End and typing, with a ring on the focused row', async () => {
    const m = await open()
    await tabTo(m.page, '#files [role=treeitem]')
    assert.equal(await focused(m.page), 'src')
    // 초점 링은 항목 전체가 아니라 그 줄에
    const ring = await m.page.evaluate(() => {
      const row = getComputedStyle(document.activeElement.querySelector(':scope > [data-slot=tree-label]'))
      return row.outlineStyle !== 'none' && parseFloat(row.outlineWidth) > 0
    })
    assert.ok(ring, 'focused row has an outline')
    await m.page.keyboard.press('ArrowDown')
    await focusIs(m.page, 'components')
    await m.page.keyboard.press('ArrowRight')
    await attrIs(m.page, 'components', 'aria-expanded', 'true')
    await m.page.keyboard.press('ArrowRight')
    await focusIs(m.page, 'button.tsx')
    await m.page.keyboard.press('ArrowLeft')
    await focusIs(m.page, 'components')
    await m.page.keyboard.press('ArrowLeft')
    await attrIs(m.page, 'components', 'aria-expanded', 'false')
    await m.page.keyboard.press('ArrowDown')
    await focusIs(m.page, 'index.ts')
    await m.page.keyboard.press('End')
    await focusIs(m.page, 'package.json')
    await m.page.keyboard.press('Home')
    await focusIs(m.page, 'src')
    await m.page.keyboard.press('r')
    await focusIs(m.page, 'README.md')
    // 화살표로는 고르지 않고, Enter로 고른다
    assert.equal(await itemAttr(m.page, 'README.md', 'aria-selected'), 'false')
    await m.page.keyboard.press('Enter')
    await attrIs(m.page, 'README.md', 'aria-selected', 'true')
    await shows(m.page, '#value', 'readme')
    // 탭 자리는 하나: Tab이면 나무를 떠난다
    await m.page.keyboard.press('Tab')
    assert.equal(await m.page.evaluate(() => !!document.activeElement?.closest('#files')), false)
    await m.close()
  })

  it('selects and expands a branch by its 44 point row, and only expands by its chevron', async () => {
    const m = await open()
    const row = await labelRect(m.page, 'docs')
    assert.ok(row.height >= 44, JSON.stringify(row))
    await m.page.mouse.click(row.left + row.width / 2, row.top + row.height / 2)
    await attrIs(m.page, 'docs', 'aria-expanded', 'true')
    await attrIs(m.page, 'docs', 'aria-selected', 'true')
    await shows(m.page, '#value', 'docs')
    await m.page.getByRole('treeitem', { name: 'guide.md', exact: true }).waitFor()
    const chevron = await chevronRect(m.page, 'src')
    await m.page.mouse.click(chevron.left + chevron.width / 2, chevron.top + chevron.height / 2)
    await attrIs(m.page, 'src', 'aria-expanded', 'false')
    assert.equal(await itemAttr(m.page, 'src', 'aria-selected'), 'false')
    assert.equal(await m.page.textContent('#value'), 'docs')
    await m.close()
  })

  it('runs right to left: indents from the right, mirrors the chevron and expands with the left arrow', async () => {
    for (const [dir, forward] of [
      ['ltr', 'ArrowRight'],
      ['rtl', 'ArrowLeft'],
    ]) {
      const m = await open({ dir })
      const parent = await chevronRect(m.page, 'src')
      const child = await chevronRect(m.page, 'components')
      if (dir === 'ltr') assert.ok(child.left > parent.left + 10, `${child.left} vs ${parent.left}`)
      else assert.ok(child.right < parent.right - 10, `${child.right} vs ${parent.right}`)
      const scale = await m.page.evaluate(() => getComputedStyle(document.querySelector('#files [data-tobi=tree-chevron]')).scale)
      assert.equal(scale, dir === 'ltr' ? 'none' : '-1 1', dir)
      await tabTo(m.page, '#files [role=treeitem]')
      for (let i = 0; i < 3; i++) await m.page.keyboard.press('ArrowDown')
      await focusIs(m.page, 'docs')
      await m.page.keyboard.press(forward)
      await attrIs(m.page, 'docs', 'aria-expanded', 'true')
      await m.close()
    }
  })

  it('stops the group and chevron transitions under reduced motion', async () => {
    const still = /^0s(, 0s)*$/
    const durations = (page) =>
      page.evaluate(() => [document.querySelector('#files [data-slot=tree-group]'), document.querySelector('#files [data-tobi=tree-chevron]')].map((el) => getComputedStyle(el).transitionDuration))
    const m = await open({ reducedMotion: 'reduce' })
    for (const d of await durations(m.page)) assert.match(d, still)
    await m.close()
    const n = await open({ reducedMotion: 'no-preference' })
    for (const d of await durations(n.page)) assert.doesNotMatch(d, still)
    await n.close()
  })

  if (ENGINE === 'chromium')
    it('paints the selected row in the system highlight in forced colours', async () => {
      const m = await open({ forcedColors: 'active' })
      const row = await labelRect(m.page, 'README.md')
      await m.page.mouse.click(row.left + row.width / 2, row.top + row.height / 2)
      await attrIs(m.page, 'README.md', 'aria-selected', 'true')
      const highlight = await m.page.evaluate(() => {
        const probe = document.createElement('span')
        probe.style.backgroundColor = 'Highlight'
        document.body.append(probe)
        return getComputedStyle(probe).backgroundColor
      })
      // 줄 바탕은 전환으로 바뀐다: 끝난 값을 기다린다
      await m.page.waitForFunction((h) => getComputedStyle(window.row('README.md')).backgroundColor === h, highlight, { timeout: 5000 })
      const other = await m.page.evaluate(() => getComputedStyle(window.row('src')).backgroundColor)
      assert.notEqual(other, highlight)
      await m.close()
    })
})
