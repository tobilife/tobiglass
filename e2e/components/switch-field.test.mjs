import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
const checkedIs = (page, s, v) => page.waitForFunction(([s, v]) => document.querySelector(s)?.getAttribute('aria-checked') === v, [s, v], { timeout: 5000 })
const sends = (page, name, value) => page.waitForFunction(([n, v]) => new FormData(document.querySelector('#f')).get(n) === v, [name, value], { timeout: 5000 })
const description = (page, s) => page.evaluate((s) => (document.querySelector(s).getAttribute('aria-describedby') ?? '').split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ').trim(), s)
const WIFI = '#wifi [role=switch]'

/** 스위치를 누르고 스무 프레임 동안 손잡이 위치(--_p)를 읽는다 */
const travel = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        const host = document.querySelector('#bt [role=switch]')
        const seen = []
        host.click()
        const tick = () => {
          seen.push(parseFloat(host.style.getPropertyValue('--_p')))
          if (seen.length < 20) requestAnimationFrame(tick)
          else resolve(seen)
        }
        requestAnimationFrame(tick)
      }),
  )

describe(`SwitchField (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every switch named (${colorScheme})`, async () => {
      const m = await mount('switch-field', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('reads as switches named by their labels and described by their descriptions', async () => {
    const m = await mount('switch-field')
    const tree = await m.page.locator('#f').ariaSnapshot()
    assert.match(tree, /- switch "Wi-Fi" \[checked\]/)
    assert.match(tree, /- switch "Bluetooth"\s*$/m)
    assert.match(tree, /- switch "Airplane mode" \[disabled\]/)
    assert.equal(await description(m.page, WIFI), 'Join known networks automatically')
    await m.close()
  })

  it('switches with Space, with a focus ring, skips the disabled row, and submits its value', async () => {
    const m = await mount('switch-field')
    await tabTo(m.page, WIFI)
    assert.ok(await hasFocusRing(m.page))
    assert.equal(await m.page.evaluate(() => new FormData(document.querySelector('#f')).get('wifi')), 'on')
    await m.page.keyboard.press('Space')
    await checkedIs(m.page, WIFI, 'false')
    await sends(m.page, 'wifi', null)
    await m.page.waitForFunction(() => document.querySelector('#value').textContent === 'false', null, { timeout: 5000 })
    await m.page.keyboard.press('Space')
    await checkedIs(m.page, WIFI, 'true')
    await sends(m.page, 'wifi', 'on')
    await m.page.keyboard.press('Tab')
    assert.equal(await m.page.evaluate(() => document.activeElement?.closest('#bt')?.querySelector('[role=switch]') === document.activeElement), true)
    await m.page.keyboard.press('Space')
    await sends(m.page, 'bt', 'yes')
    // 꺼진 스위치는 건너뛴다: 다음 조작 요소로 간다 (페이지 끝을 넘는 Tab은 엔진마다 달라 뒤에 단추를 둔다)
    await m.page.keyboard.press('Tab')
    assert.equal(await m.page.evaluate(() => document.activeElement?.id), 'save')
    await m.close()
  })

  it('switches from anywhere on its 44 point row: the label, the description and the space between', async () => {
    const m = await mount('switch-field')
    const row = await rect(m.page, '#wifi [data-tobi=switch-field]')
    assert.ok(row.height >= 44, JSON.stringify(row))
    const desc = await rect(m.page, '#wifi [data-tobi=switch-field-description]')
    await m.page.mouse.click(desc.left + desc.width / 2, desc.top + desc.height / 2)
    await checkedIs(m.page, WIFI, 'false')
    await sends(m.page, 'wifi', null)
    const label = await rect(m.page, '#wifi [data-tobi=switch-field-label]')
    await m.page.mouse.click(label.left + label.width / 2, label.top + label.height / 2)
    await checkedIs(m.page, WIFI, 'true')
    const text = await rect(m.page, '#bt [data-tobi=switch-field-text]')
    const control = await rect(m.page, '#bt [role=switch]')
    assert.ok(control.left - text.right > 8, 'there is room between the text and the switch')
    await m.page.mouse.click((text.right + control.left) / 2, control.top + control.height / 2)
    await checkedIs(m.page, '#bt [role=switch]', 'true')
    await sends(m.page, 'bt', 'yes')
    const air = await rect(m.page, '#air [data-tobi=switch-field-label]')
    await m.page.mouse.click(air.left + air.width / 2, air.top + air.height / 2)
    // 정해 둔 시간을 기다리지 않는다: 다른 줄을 누르고 그 변화가 보인 뒤에 꺼진 줄이 그대로인지 본다
    const bt = await rect(m.page, '#bt [data-tobi=switch-field-label]')
    await m.page.mouse.click(bt.left + bt.width / 2, bt.top + bt.height / 2)
    await sends(m.page, 'bt', null)
    assert.equal(await m.page.getAttribute('#air [role=switch]', 'aria-checked'), 'false')
    await m.close()
  })

  it('runs right to left: the text on the right, the switch on the left, and an on thumb at the left end', async () => {
    for (const [dir, text, thumb] of [
      ['ltr', 'left', 'right'],
      ['rtl', 'right', 'left'],
    ]) {
      const m = await mount('switch-field', { dir })
      assert.equal(await sideOf(m.page, '#wifi [data-tobi=switch-field-text]', WIFI), text, dir)
      assert.equal(await sideOf(m.page, '#wifi .thumb', '#wifi .track'), thumb, dir)
      await m.close()
    }
  })

  it('springs the thumb across, and jumps it under reduced motion', async () => {
    const between = (frames) => frames.some((p) => p > 0.02 && p < 0.98)
    const m = await mount('switch-field', { reducedMotion: 'no-preference' })
    const moving = await travel(m.page)
    assert.ok(between(moving), JSON.stringify(moving))
    await m.close()
    const n = await mount('switch-field', { reducedMotion: 'reduce' })
    const still = await travel(n.page)
    assert.ok(!between(still), JSON.stringify(still))
    assert.equal(still.at(-1), 1)
    await n.close()
  })

  if (ENGINE === 'chromium')
    it('fills an on track with the system highlight in forced colours', async () => {
      const m = await mount('switch-field', { forcedColors: 'active' })
      const [on, off, highlight] = await m.page.evaluate(() => {
        const probe = document.createElement('span')
        probe.style.backgroundColor = 'Highlight'
        document.body.append(probe)
        const bg = (s) => getComputedStyle(document.querySelector(s)).backgroundColor
        return [bg('#wifi .track'), bg('#bt .track'), getComputedStyle(probe).backgroundColor]
      })
      assert.equal(on, highlight)
      assert.notEqual(off, highlight)
      await m.close()
    })
})
