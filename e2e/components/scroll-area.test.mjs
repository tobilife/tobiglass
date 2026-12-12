import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, styleOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const view = (id) => `#${id} [data-tobi=scroll-area-viewport]`
const bar = (id, o = 'vertical') => `#${id} [data-tobi=scroll-area-bar][data-orientation=${o}]`
const thumb = (id, o = 'vertical') => `${bar(id, o)} [data-tobi=scroll-area-thumb]`
const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
/** 스크롤 위치가 조건에 맞을 때까지 기다린다 */
const until = (page, id, test) =>
  page.waitForFunction(
    ([s, t]) => {
      const v = document.querySelector(s)
      return new Function('v', `return ${t}`)(v)
    },
    [view(id), test],
    { timeout: 5000 },
  ).catch(async (error) => {
    // 시간이 다 되면 그때의 위치와 초점을 알려 준다
    const at = await page.evaluate((s) => {
      const v = document.querySelector(s)
      return { scrollTop: v.scrollTop, scrollHeight: v.scrollHeight, clientHeight: v.clientHeight, focus: document.activeElement?.outerHTML.slice(0, 80) }
    }, view(id))
    throw new Error(`${test} never held: ${JSON.stringify(at)}`, { cause: error })
  })
/** 스크롤되는 뷰포트가 탭 자리가 될 때까지 (재고 나서 UI SDK가 tabindex를 단다) */
const stop = (page, id) => page.waitForFunction((s) => document.querySelector(s)?.getAttribute('tabindex') === '0', view(id), { timeout: 5000 })
const colour = (page, value) =>
  page.evaluate((v) => {
    const probe = document.createElement('i')
    probe.style.color = v
    document.getElementById('root').append(probe)
    const c = getComputedStyle(probe).color
    probe.remove()
    return c
  }, value)

describe(`ScrollArea (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every region named (${colorScheme})`, async () => {
      const m = await mount('scroll-area', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('is a named region; its scrollbars are hidden from screen readers', async () => {
    const m = await mount('scroll-area')
    const tree = await m.page.locator('#notes').ariaSnapshot()
    assert.match(tree, /- region "Release notes"/)
    assert.match(tree, /Release note line 1/)
    assert.equal(await m.page.getAttribute(bar('notes'), 'aria-hidden'), 'true')
    await m.close()
  })

  it('is a tab stop only while it scrolls and holds nothing focusable', async () => {
    const m = await mount('scroll-area')
    await stop(m.page, 'notes')
    // 링크를 담은 것은 링크로 스크롤되고, 넘치지 않는 것은 스크롤할 것이 없다
    const stops = await m.page.evaluate((ids) => ids.map((s) => document.querySelector(s).getAttribute('tabindex')), [view('links'), view('short')])
    assert.ok(stops.every((t) => t !== '0'), JSON.stringify(stops))
    await tabTo(m.page, '#links a')
    assert.equal(await m.page.evaluate(() => document.activeElement?.textContent), 'Link 1')
    await m.close()
  })

  it('scrolls with the keyboard from a focused viewport with a visible ring', async () => {
    const m = await mount('scroll-area')
    await stop(m.page, 'notes')
    await tabTo(m.page, view('notes'))
    assert.ok(await hasFocusRing(m.page))
    const top = (await rect(m.page, thumb('notes'))).top
    await m.page.keyboard.press('ArrowDown')
    await until(m.page, 'notes', 'v.scrollTop > 0')
    await m.page.keyboard.press('End')
    await until(m.page, 'notes', 'v.scrollTop + v.clientHeight >= v.scrollHeight - 1')
    // 손잡이가 따라 내려간다
    await m.page.waitForFunction(([s, t]) => document.querySelector(s).getBoundingClientRect().top > t + 40, [thumb('notes'), top], { timeout: 5000 })
    await m.page.keyboard.press('Home')
    // WebKit은 Home 뒤에 scrollTop을 1에 남긴다(부동소수 반올림), 1픽셀은 맨 위로 본다
    await until(m.page, 'notes', 'v.scrollTop <= 1')
    await m.close()
  })

  it('scrolls sideways with arrow keys when the content is wide', async () => {
    const m = await mount('scroll-area')
    await stop(m.page, 'notes')
    await stop(m.page, 'wide')
    await tabTo(m.page, view('wide'))
    await m.page.keyboard.press('ArrowRight')
    await until(m.page, 'wide', 'Math.abs(v.scrollLeft) > 0')
    assert.equal(await m.page.locator(bar('wide', 'horizontal')).count(), 1)
    await m.close()
  })

  it('draws a thin overlay scrollbar whose thumb drags the view', async () => {
    const m = await mount('scroll-area')
    // UI SDK는 넘침을 잰 뒤에야 막대를 보인다(그 전엔 display:none), 재기 전에 기다린다
    await stop(m.page, 'notes')
    const v = await rect(m.page, view('notes'))
    // 겉 막대는 내용 위에 얹힌다: 뷰포트 안쪽, 글 끝 쪽 가장자리
    const b = await rect(m.page, bar('notes'))
    assert.ok(b.width <= 12, `thin bar (${b.width})`)
    assert.ok(Math.abs(b.right - v.right) < 1, `bar on the edge (${b.right} vs ${v.right})`)
    // 올라가 있으면 보인다
    await m.page.mouse.move(v.left + v.width / 2, v.top + v.height / 2)
    await m.page.waitForFunction((s) => document.querySelector(s).hasAttribute('data-visible'), bar('notes'), { timeout: 5000 })
    const t = await rect(m.page, thumb('notes'))
    assert.ok(t.height > 10 && t.height < v.height, `thumb sized to the view (${t.height})`)
    await m.page.mouse.move(t.left + t.width / 2, t.top + t.height / 2)
    await m.page.mouse.down()
    await m.page.mouse.move(t.left + t.width / 2, t.top + t.height / 2 + 60, { steps: 6 })
    await m.page.mouse.up()
    await until(m.page, 'notes', 'v.scrollTop > 60')
    await m.close()
  })

  it('puts the vertical bar on the end side in right-to-left pages', async () => {
    for (const [dir, side] of [
      ['ltr', 'right'],
      ['rtl', 'left'],
    ]) {
      const m = await mount('scroll-area', { dir })
      await stop(m.page, 'notes')
      assert.equal(await sideOf(m.page, bar('notes'), view('notes')), side, dir)
      await m.close()
    }
  })

  it('eases the thumb, but not under reduced motion', async () => {
    const m = await mount('scroll-area')
    assert.ok((await styleOf(m.page, thumb('notes'), 'transition-duration')).split(',').some((d) => parseFloat(d) > 0))
    await m.close()
    const still = await mount('scroll-area', { reducedMotion: 'reduce' })
    const durations = await styleOf(still.page, thumb('notes'), 'transition-duration')
    assert.ok(durations.split(',').every((d) => parseFloat(d) === 0), durations)
    await still.close()
  })

  if (ENGINE === 'chromium')
    // 강제 색은 Playwright가 Chromium에서만 흉내 낸다
    it('draws the thumb in the text colour in forced colours', async () => {
      const m = await mount('scroll-area', { forcedColors: 'active' })
      assert.equal(await styleOf(m.page, thumb('notes'), 'background-color'), await colour(m.page, 'CanvasText'))
      await m.close()
    })
})
