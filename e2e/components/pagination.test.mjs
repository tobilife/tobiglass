import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, styleOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const named = (scope, label) => `${scope} [aria-label="${label}"]`
const current = (page, scope) => page.evaluate((s) => document.querySelector(`${s} [aria-current=page]`)?.getAttribute('aria-label') ?? null, scope)
const focused = (page) => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '')
/** 출력이 `text`가 될 때까지 기다린다 (React가 다시 그린 뒤) */
const shows = (page, text) => page.waitForFunction((t) => document.querySelector('#page')?.textContent === t, text, { timeout: 5000 })
const marked = (page, s) => page.waitForFunction((s) => document.querySelector(s)?.getAttribute('aria-current') === 'page', s, { timeout: 5000 })
// 이 페이지에서 색 하나(토큰이나 시스템 색)가 무슨 색으로 계산되는가
const colour = (page, value) =>
  page.evaluate((v) => {
    const probe = document.createElement('i')
    probe.style.color = v
    document.getElementById('root').append(probe)
    const c = getComputedStyle(probe).color
    probe.remove()
    return c
  }, value)

describe(`Pagination (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every control named (${colorScheme})`, async () => {
      const m = await mount('pagination', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('is a named navigation landmark with a list of page buttons, the current page marked and the gaps hidden', async () => {
    const m = await mount('pagination')
    const tree = await m.page.locator('#buttons').ariaSnapshot()
    assert.match(tree, /- navigation "Pagination":\s*\n\s*- list:/)
    assert.match(tree, /- button "Previous page"/)
    assert.match(tree, /- button "Page 1"/)
    assert.match(tree, /- button "Page 10"/)
    assert.match(tree, /- button "Next page"/)
    assert.equal(await current(m.page, '#buttons'), 'Page 1')
    assert.equal(await m.page.getAttribute(named('#buttons', 'Previous page'), 'aria-disabled'), 'true')
    const links = await m.page.locator('#links').ariaSnapshot()
    assert.match(links, /- navigation "Results pages"/)
    assert.match(links, /- link "Page 11"/)
    // 줄임표는 그림일 뿐: 읽지 않는다
    assert.doesNotMatch(links, /…/)
    assert.equal(await m.page.locator('#links [data-tobi=pagination-ellipsis]').count(), 2)
    await m.close()
  })

  it('pages with Enter and Space on the steps, keeping focus and a visible ring', async () => {
    const m = await mount('pagination')
    await tabTo(m.page, named('#buttons', 'Next page'))
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('Enter')
    await shows(m.page, '2')
    assert.equal(await current(m.page, '#buttons'), 'Page 2')
    assert.equal(await focused(m.page), 'Next page')
    await m.page.keyboard.press('Space')
    await shows(m.page, '3')
    assert.equal(await current(m.page, '#buttons'), 'Page 3')
    assert.equal(await m.page.getAttribute(named('#buttons', 'Previous page'), 'aria-disabled'), null)
    // 쪽 단추로도: 뒤로 가 마지막 쪽을 누른다
    await m.page.keyboard.press('Shift+Tab')
    assert.equal(await focused(m.page), 'Page 10')
    await m.page.keyboard.press('Enter')
    await shows(m.page, '10')
    assert.equal(await m.page.getAttribute(named('#buttons', 'Next page'), 'aria-disabled'), 'true')
    // 끝에서도 다음 단추는 초점을 받지만 아무것도 하지 않는다
    await m.page.keyboard.press('Tab')
    assert.equal(await focused(m.page), 'Next page')
    await m.page.keyboard.press('Enter')
    await m.page.waitForTimeout(100)
    assert.equal(await m.page.textContent('#page'), '10')
    await m.close()
  })

  it('follows real links by keyboard and moves the current page', async () => {
    const m = await mount('pagination')
    assert.equal(await m.page.getAttribute(named('#links', 'Page 11'), 'href'), '#page-11')
    assert.equal(await m.page.getAttribute(named('#links', 'Next page'), 'href'), '#page-11')
    await tabTo(m.page, named('#links', 'Page 11'))
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('Enter')
    await m.page.waitForFunction(() => location.hash === '#page-11', null, { timeout: 5000 })
    await marked(m.page, named('#links', 'Page 11'))
    assert.equal(await current(m.page, '#links'), 'Page 11')
    await m.close()
  })

  it('gives every page and step a 44 point target', async () => {
    const m = await mount('pagination')
    const small = await m.page.evaluate(() =>
      [...document.querySelectorAll('#buttons [data-tobi=pagination-page], #buttons [data-tobi=pagination-step]')]
        .map((el) => el.getBoundingClientRect())
        .filter((r) => r.width < 44 || r.height < 44)
        .map((r) => `${r.width}x${r.height}`),
    )
    assert.deepEqual(small, [])
    assert.equal(await m.page.locator('#buttons [data-tobi=pagination-page]').count(), 6)
    await m.close()
  })

  it('pages by pointer', async () => {
    const m = await mount('pagination')
    await m.page.click(named('#buttons', 'Page 3'))
    await shows(m.page, '3')
    await m.page.click(named('#buttons', 'Previous page'))
    await shows(m.page, '2')
    assert.equal(await current(m.page, '#buttons'), 'Page 2')
    await m.close()
  })

  it('runs right to left: previous on the right, its chevron turned', async () => {
    for (const [dir, side] of [
      ['ltr', 'left'],
      ['rtl', 'right'],
    ]) {
      const m = await mount('pagination', { dir })
      const prev = named('#buttons', 'Previous page')
      assert.equal(await sideOf(m.page, prev, named('#buttons', 'Next page')), side, dir)
      assert.equal(await sideOf(m.page, named('#buttons', 'Page 1'), named('#buttons', 'Page 2')), side, dir)
      const turn = await styleOf(m.page, `${prev} svg`, 'transform')
      if (dir === 'rtl') assert.notEqual(turn, 'none', 'chevron mirrored')
      else assert.equal(turn, 'none')
      await m.close()
    }
  })

  it('animates presses, but not under reduced motion', async () => {
    const m = await mount('pagination')
    const s = named('#buttons', 'Page 2')
    assert.ok((await styleOf(m.page, s, 'transition-duration')).split(',').some((d) => parseFloat(d) > 0))
    await m.close()
    const still = await mount('pagination', { reducedMotion: 'reduce' })
    const durations = await styleOf(still.page, s, 'transition-duration')
    assert.ok(durations.split(',').every((d) => parseFloat(d) === 0), durations)
    await still.close()
  })

  if (ENGINE === 'chromium')
    // 강제 색은 Playwright가 Chromium에서만 흉내 낸다
    it('marks the current page in the highlight colour in forced colours', async () => {
      const m = await mount('pagination', { forcedColors: 'active' })
      const highlight = await colour(m.page, 'Highlight')
      assert.equal(await styleOf(m.page, '#buttons [aria-current=page]', 'background-color'), highlight)
      assert.notEqual(await styleOf(m.page, named('#buttons', 'Page 2'), 'background-color'), highlight)
      await m.close()
    })
})
