import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { hasFocusRing, moving, tabTo, unnamed } from '../lib/a11y.mjs'
import { count, ENGINE, focusedText, listen, open, shutdown } from '../lib/element.mjs'

after(shutdown)

const TAG = 'tobi-disclosure'
const isOpen = (page, id) => page.evaluate((id) => document.getElementById(id).open, id)
const height = (page, id) => page.evaluate((id) => document.getElementById(id).getBoundingClientRect().height, id)
// 높이 움직임과 꺾쇠의 전환이 모두 끝났다. 도중의 값은 읽지 않는다 (Firefox는 전환을 두어 프레임만 그리기도 한다)
const settled = (page) =>
  page.waitForFunction(
    () => document.querySelectorAll('tobi-disclosure details[data-moving]').length === 0 && document.getElementById('root').getAnimations({ subtree: true }).every((a) => a.playState !== 'running'),
    null,
    { timeout: 5000 },
  )
const chevron = (page, id) => page.evaluate((id) => getComputedStyle(document.querySelector(`#${id} > summary`), '::before').rotate, id)

describe(`<tobi-disclosure> (${ENGINE})`, () => {
  it('keeps the native details and summary, drawn as a 44pt row without the native marker', async () => {
    const { page, errors, close } = await open('disclosure', TAG)
    assert.deepEqual(errors, [])
    const row = await page.evaluate(() => {
      const summary = document.querySelector('#table > summary')
      const s = getComputedStyle(summary)
      return { tag: summary.parentElement.localName, focusable: summary.tabIndex, display: s.display, tall: summary.getBoundingClientRect().height >= 44 }
    })
    assert.deepEqual(row, { tag: 'details', focusable: 0, display: 'flex', tall: true })
    assert.deepEqual(await unnamed(page), [])
    await close()
  })

  it('a click grows it open and shrinks it closed, firing one toggle each way', async () => {
    const { page, close } = await open('disclosure', TAG)
    await listen(page, '#table', 'toggle')
    const closed = await height(page, 'table')
    // 움직임이 있는지는 누른 그 작업 안에서 본다: 느린 기계에서도 끝나기 전이다
    const started = await page.evaluate(() => {
      document.querySelector('#table > summary').click()
      return [document.getElementById('table').open, document.getElementById('table').getAttribute('data-moving'), document.getElementById('table').getAnimations().length]
    })
    assert.deepEqual(started, [true, 'open', 1], 'the height animates')
    await settled(page)
    const opened = await height(page, 'table')
    assert.ok(opened > closed + 20, `${opened} should be taller than ${closed}`)
    assert.equal(await chevron(page, 'table'), '90deg')
    await page.locator('#table > summary').click()
    // 닫히는 동안은 열린 채로 줄어든다
    assert.equal(await isOpen(page, 'table'), true)
    await settled(page)
    assert.equal(await isOpen(page, 'table'), false)
    assert.ok(Math.abs((await height(page, 'table')) - closed) < 1)
    assert.equal(await chevron(page, 'table'), 'none')
    // toggle 이벤트는 열림이 바뀐 뒤의 작업에서 온다
    await page.waitForFunction(() => window.__events['#table toggle'] >= 2, null, { timeout: 5000 }).catch(() => {})
    assert.equal(await count(page, '#table', 'toggle'), 2)
    await close()
  })

  it('Enter and Space toggle it from the keyboard, with a focus ring', async () => {
    const { page, close } = await open('disclosure', TAG)
    await tabTo(page, '#table > summary')
    assert.ok(await hasFocusRing(page))
    await page.keyboard.press('Enter')
    await settled(page)
    assert.equal(await isOpen(page, 'table'), true)
    await page.keyboard.press('Space')
    await settled(page)
    assert.equal(await isOpen(page, 'table'), false)
    await close()
  })

  it('details that share a name open one at a time; arrows, Home and End move between their summaries', async () => {
    const { page, close } = await open('disclosure', TAG)
    await page.locator('#q1 > summary').click()
    await settled(page)
    await page.locator('#q2 > summary').click()
    await settled(page)
    assert.deepEqual([await isOpen(page, 'q1'), await isOpen(page, 'q2')], [false, true])
    // 누른 요약 줄이 초점을 받는지는 엔진마다 다르다 (Safari는 받지 않는다): 직접 옮긴다
    await page.locator('#q2 > summary').focus()
    await page.keyboard.press('ArrowDown')
    assert.match(await focusedText(page), /^How do refunds work\?/)
    await page.keyboard.press('ArrowDown')
    assert.equal(await focusedText(page), 'Can I pause my plan?')
    await page.keyboard.press('End')
    assert.match(await focusedText(page), /^How do refunds work\?/)
    await page.keyboard.press('Home')
    assert.equal(await focusedText(page), 'Can I pause my plan?')
    // 혼자 있는 단락은 화살표를 페이지에 남긴다
    await page.locator('#table > summary').focus()
    await page.keyboard.press('ArrowDown')
    assert.equal(await focusedText(page), 'Show the runs as a table')
    await close()
  })

  it('a link inside the summary follows the link and leaves the section shut', async () => {
    const { page, close } = await open('disclosure', TAG)
    await page.locator('#more').click()
    assert.equal(await isOpen(page, 'q3'), false)
    assert.match(page.url(), /#refunds$/)
    await close()
  })

  it('with reduced motion it opens at once, nothing moves', async () => {
    const { page, close } = await open('disclosure', TAG, { reducedMotion: 'reduce' })
    await page.locator('#table > summary').click()
    assert.equal(await isOpen(page, 'table'), true)
    assert.equal(await moving(page, '#one'), 0)
    assert.equal(await page.locator('#table[data-moving]').count(), 0)
    await close()
  })

  it('toggle() opens and closes from a script; a second details with the same name closes the first', async () => {
    const { page, close } = await open('disclosure', TAG)
    await page.evaluate(() => document.getElementById('faq').toggle(document.getElementById('q1'), true))
    await settled(page)
    assert.equal(await isOpen(page, 'q1'), true)
    // 엔진이 <details name>을 모르면 요소가 대신 닫는다
    await page.evaluate(() => (document.getElementById('q3').open = true))
    await page.waitForFunction(() => !document.getElementById('q1').open, null, { timeout: 5000 })
    await page.evaluate(() => document.getElementById('faq').toggle(document.getElementById('q3'), false))
    await settled(page)
    assert.deepEqual([await isOpen(page, 'q1'), await isOpen(page, 'q3')], [false, false])
    // 닫히는 도중(아직 open)에 다시 누르면 다시 열린다
    await page.evaluate(() => (document.getElementById('table').open = true))
    await page.evaluate(() => {
      const summary = document.querySelector('#table > summary')
      summary.click()
      summary.click()
    })
    await settled(page)
    assert.equal(await isOpen(page, 'table'), true)
    await close()
  })

  it('a page that draws its own marker can drop the chevron', async () => {
    const { page, close } = await open('disclosure', TAG)
    const content = await page.evaluate(() => {
      document.getElementById('faq').style.setProperty('--disclosure-marker', 'none')
      return getComputedStyle(document.querySelector('#q1 > summary'), '::before').content
    })
    assert.equal(content, 'none')
    await close()
  })

  it('mirrors the chevron in right-to-left text', async () => {
    const { page, close } = await open('disclosure', TAG, { dir: 'rtl' })
    const scale = await page.evaluate(() => getComputedStyle(document.querySelector('#table > summary'), '::before').scale)
    assert.equal(scale, '-1 1')
    await page.locator('#table > summary').click()
    await settled(page)
    assert.equal(await chevron(page, 'table'), '-90deg')
    await close()
  })
})
