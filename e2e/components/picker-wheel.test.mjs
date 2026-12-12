import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, styleOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

/** 바퀴에서 고른 줄의 글 */
const selected = (page, id) => page.evaluate((id) => document.querySelector(`#${id} [aria-selected=true]`)?.textContent ?? null, id)
/** 지금 바퀴의 상태: 기다림이 실패했을 때 무엇이 어긋났는지 보인다 */
const state = (page, id) =>
  page.evaluate((id) => {
    const wheel = document.querySelector(`#${id}`)
    const a = document.activeElement
    return JSON.stringify({
      selected: wheel.querySelector('[aria-selected=true]')?.textContent ?? null,
      focus: a === document.body ? 'body' : `${a?.getAttribute('role') ?? a?.tagName} ${a?.textContent?.slice(0, 12)}`,
      scrollTop: Math.round(wheel.scrollTop),
      keys: window.__keys ?? [],
    })
  }, id)
const selects = async (page, id, text) => {
  try {
    await page.waitForFunction(([id, t]) => document.querySelector(`#${id} [aria-selected=true]`)?.textContent === t, [id, text], { timeout: 5000 })
  } catch (error) {
    throw new Error(`#${id} never selected ${text}: ${await state(page, id)}`, { cause: error })
  }
}
/** 눌린 키와 그 키가 기본 동작을 막았는지 적어 둔다 (실패 보고용) */
const logKeys = (page) =>
  page.evaluate(() => {
    window.__keys = []
    addEventListener('keydown', (e) => window.__keys.push([e.key, e.target.getAttribute?.('role'), e.target.textContent?.slice(0, 12), e.defaultPrevented]))
    // 고른 줄이 바뀐 차례도 적는다
    new MutationObserver((records) => {
      for (const r of records) if (r.target.getAttribute('aria-selected') === 'true') window.__keys.push(['selected', r.target.textContent, Math.round(performance.now())])
    }).observe(document.querySelector('#hour'), { subtree: true, attributeFilter: ['aria-selected'] })
  })
const focusIs = (page, text) => page.waitForFunction((t) => document.activeElement?.getAttribute('role') === 'option' && document.activeElement.textContent === t, text, { timeout: 5000 })
/** 고른 줄의 가운데가 바퀴 가운데에서 몇 px 떨어져 있나 */
const offCenter = (page, id) =>
  page.evaluate((id) => {
    const wheel = document.querySelector(`#${id}`)
    const row = wheel.querySelector('[aria-selected=true]')
    const a = wheel.getBoundingClientRect()
    const b = row.getBoundingClientRect()
    return b.top + b.height / 2 - (a.top + a.height / 2)
  }, id)
/** 고른 줄이 가운데에 올 때까지 기다린다 */
const centered = (page, id) =>
  page.waitForFunction(
    (id) => {
      const wheel = document.querySelector(`#${id}`)
      const row = wheel?.querySelector('[aria-selected=true]')
      if (!row) return false
      const a = wheel.getBoundingClientRect()
      const b = row.getBoundingClientRect()
      return Math.abs(b.top + b.height / 2 - (a.top + a.height / 2)) < 2
    },
    id,
    { timeout: 5000 },
  )
/** 바퀴를 굴려 `text` 줄이 가운데에 오게 한다 (손가락이나 휠이 하듯 스크롤만) */
const scrollTo = (page, id, text) =>
  page.evaluate(
    ([id, t]) => {
      const wheel = document.querySelector(`#${id}`)
      const row = [...wheel.querySelectorAll('[role=option]')].find((o) => o.textContent === t)
      wheel.scrollTop = row.offsetTop + row.offsetHeight / 2 - wheel.clientHeight / 2
    },
    [id, text],
  )
const sends = (page, name, value) => page.waitForFunction(([n, v]) => new FormData(document.querySelector('#form')).get(n) === v, [name, value], { timeout: 5000 })

describe(`PickerWheel (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every wheel named (${colorScheme})`, async () => {
      const m = await mount('picker-wheel', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as named listboxes of options, the chosen one selected and the disabled one marked', async () => {
    const m = await mount('picker-wheel')
    const { page } = m
    assert.match(await page.locator('#hour').ariaSnapshot(), /- listbox "Hour"[\s\S]*- option "09" \[selected\]/)
    assert.equal(await page.locator('#hour').getByRole('option').count(), 12)
    assert.equal(await page.getByRole('option', { name: 'Medium', exact: true, disabled: true }).count(), 1)
    assert.equal(await page.getAttribute('#hour', 'aria-orientation'), 'vertical')
    await m.close()
  })

  it('starts with the chosen option in the middle of the wheel', async () => {
    const m = await mount('picker-wheel')
    await centered(m.page, 'hour')
    await centered(m.page, 'minute')
    assert.ok((await m.page.$eval('#hour', (el) => el.scrollTop)) > 0, 'the wheel scrolled to 09')
    await m.close()
  })

  it('picks with the arrow keys, Home, End, Page Down and typing, bringing each pick to the middle', async () => {
    const m = await mount('picker-wheel')
    const { page } = m
    await logKeys(page)
    await tabTo(page, '#hour [role=option]')
    assert.equal(await selected(page, 'hour'), '09')
    assert.ok(await hasFocusRing(page), 'the focused option shows a ring')
    await page.keyboard.press('ArrowDown')
    await focusIs(page, '10')
    await selects(page, 'hour', '10')
    await page.waitForFunction(() => document.querySelector('#hour-value')?.textContent === '10')
    await centered(page, 'hour')
    await page.keyboard.press('ArrowUp')
    await selects(page, 'hour', '09')
    await page.keyboard.press('End')
    await selects(page, 'hour', '12')
    await centered(page, 'hour')
    await page.keyboard.press('Home')
    await selects(page, 'hour', '01')
    await centered(page, 'hour')
    // 가운데 판정은 2px 안이면 맞다: 미끄러짐의 마지막 1px이 끝나 맨 위에 닿기까지 기다린다
    await page.waitForFunction(() => Math.round(document.querySelector('#hour').scrollTop) === 0, null, { timeout: 5000 })
    await page.keyboard.type('05')
    await selects(page, 'hour', '05')
    await page.keyboard.press('PageDown')
    // 열 줄 아래는 끝을 넘는다: 끝에서 멈춘다
    await selects(page, 'hour', '12')
    await sends(page, 'hour', '12')
    // 탭 자리는 하나: Tab이면 다음 바퀴로
    await page.keyboard.press('Tab')
    await focusIs(page, '30')
    await m.close()
  })

  it('skips a disabled option with the keys', async () => {
    const m = await mount('picker-wheel')
    const { page } = m
    await tabTo(page, '#size [role=option]')
    await focusIs(page, 'Small')
    await page.keyboard.press('ArrowDown')
    await selects(page, 'size', 'Large')
    await sends(page, 'size', 'l')
    await m.close()
  })

  it('picks the option a scroll stops on, and moves focus along with it', async () => {
    const m = await mount('picker-wheel')
    const { page } = m
    await centered(page, 'hour')
    await tabTo(page, '#hour [role=option]')
    await focusIs(page, '09')
    await scrollTo(page, 'hour', '03')
    await selects(page, 'hour', '03')
    await page.waitForFunction(() => document.querySelector('#hour-value')?.textContent === '03')
    await sends(page, 'hour', '03')
    await focusIs(page, '03')
    await centered(page, 'hour')
    await m.close()
  })

  it('springs back from a disabled option it stops on', async () => {
    const m = await mount('picker-wheel')
    const { page } = m
    await centered(page, 'size')
    await scrollTo(page, 'size', 'Medium')
    // 고를 수 없는 줄에서 멈추면 가장 가까운, 고를 수 있는 줄로 돌아간다
    await page.waitForFunction(() => document.querySelector('#size').scrollTop < 2, null, { timeout: 5000 })
    assert.equal(await selected(page, 'size'), 'Small')
    assert.equal(await page.getAttribute('#size [data-value=m]', 'aria-selected'), 'false')
    await m.close()
  })

  it('picks with the mouse wheel and with a press', async () => {
    const m = await mount('picker-wheel')
    const { page } = m
    await centered(page, 'hour')
    const box = await page.locator('#hour').boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.wheel(0, 130)
    await page.waitForFunction(() => Number(document.querySelector('#hour [aria-selected=true]')?.textContent) > 9, null, { timeout: 5000 })
    await centered(page, 'hour')
    await page.locator('#minute [role=option]', { hasText: '35' }).click()
    await selects(page, 'minute', '35')
    await centered(page, 'minute')
    await sends(page, 'minute', '35')
    await m.close()
  })

  it('submits every wheel and goes back to the defaults on reset', async () => {
    const m = await mount('picker-wheel')
    const { page } = m
    await tabTo(page, '#hour [role=option]')
    await page.keyboard.press('ArrowDown')
    await selects(page, 'hour', '10')
    await page.click('#form button[type=submit]')
    await page.waitForFunction(() => document.querySelector('#sent')?.textContent === '["10","30","s"]')
    await page.click('#form button[type=reset]')
    await selects(page, 'hour', '09')
    await sends(page, 'hour', '09')
    await centered(page, 'hour')
    await m.close()
  })

  it('stays vertical in right-to-left text: Up and Down pick, Left and Right do nothing', async () => {
    const m = await mount('picker-wheel', { dir: 'rtl' })
    const { page } = m
    assert.equal(await styleOf(page, '#hour', 'direction'), 'rtl')
    await tabTo(page, '#hour [role=option]')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowRight')
    assert.equal(await selected(page, 'hour'), '09')
    await page.keyboard.press('ArrowDown')
    await selects(page, 'hour', '10')
    await centered(page, 'hour')
    await m.close()
  })

  it('jumps straight to a pick and snaps one option at a time for reduced motion', async () => {
    const moving = await mount('picker-wheel')
    assert.equal(await styleOf(moving.page, '#hour [role=option]', 'scroll-snap-stop'), 'normal')
    await moving.close()
    const still = await mount('picker-wheel', { reducedMotion: 'reduce' })
    const { page } = still
    assert.equal(await styleOf(page, '#hour [role=option]', 'scroll-snap-stop'), 'always')
    assert.doesNotMatch(await styleOf(page, '#hour [role=option]', 'transition-duration'), /[1-9]/)
    await centered(page, 'hour')
    await tabTo(page, '#hour [role=option]')
    await page.keyboard.press('End')
    await selects(page, 'hour', '12')
    // 미끄러지지 않는다: 두 프레임 안에 이미 가운데에 있다
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    assert.ok(Math.abs(await offCenter(page, 'hour')) < 2, 'no smooth scroll under reduced motion')
    await still.close()
  })

  if (ENGINE === 'chromium')
    it('drops the fade for a solid edge and a highlighted pick in forced colours', async () => {
      const normal = await mount('picker-wheel')
      assert.notEqual(await styleOf(normal.page, '#hour', 'mask-image'), 'none')
      await normal.close()
      const m = await mount('picker-wheel', { forcedColors: 'active' })
      assert.equal(await styleOf(m.page, '#hour', 'mask-image'), 'none')
      assert.notEqual(await styleOf(m.page, '#hour', 'border-top-style'), 'none')
      await tabTo(m.page, '#hour [role=option]')
      assert.equal(await styleOf(m.page, '#hour [aria-selected=true]', 'outline-style'), 'solid')
      await m.close()
    })
})
