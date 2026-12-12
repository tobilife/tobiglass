import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, sideOf, styleOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

// 세 자르개가 다 보이게 창을 길게 연다 (유리는 화면 가까이에서만 그린다)
const open = (options = {}) => mount('image-cropper', { viewport: { width: 640, height: 1200 }, ...options })
const sel = (id) => `#${id} [data-tobi=image-cropper-selection]`
const handle = (id, at) => `#${id} [data-tobi=image-cropper-handle][data-position=${at}]`
const zoom = (id) => `#${id} [data-tobi=image-cropper-zoom]`
const rect = (page, s) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), s)
/** 자르기 영역의 aria-valuetext("320 by 240 pixels, at 40, 30")가 `value`가 될 때까지 기다린다 */
const textIs = (page, id, value) =>
  page.waitForFunction(([s, v]) => document.querySelector(s)?.getAttribute('aria-valuetext') === v, [sel(id), value], { timeout: 5000 })
/** aria-valuetext가 `prefix`로 시작할 때까지 */
const textStarts = (page, id, prefix) =>
  page.waitForFunction(([s, v]) => (document.querySelector(s)?.getAttribute('aria-valuetext') ?? '').startsWith(v), [sel(id), prefix], { timeout: 5000 })
const sizeOf = async (page, id) => {
  const [, w, h] = (await page.getAttribute(sel(id), 'aria-valuetext')).match(/^(\d+) by (\d+)/)
  return [Number(w), Number(h)]
}
const outputIs = (page, id, value) => page.waitForFunction(([s, v]) => document.querySelector(s)?.textContent === v, [`#${id}`, value], { timeout: 5000 })
/** 계산된 스타일 하나가 `value`가 될 때까지 (전환 중간 값은 읽지 않는다) */
const styleIs = (page, s, property, value) =>
  page.waitForFunction(([s, p, v]) => getComputedStyle(document.querySelector(s)).getPropertyValue(p) === v, [s, property, value], { timeout: 5000 })
/** 초점 받은 요소에 외곽선이 보이는가 (자르기 영역은 늘 그림자가 있으니 그림자는 세지 않는다) */
const outlined = (page) =>
  page.evaluate(() => {
    const s = getComputedStyle(document.activeElement)
    return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0
  })
const focusedIs = (page, s) => page.evaluate((s) => document.activeElement?.matches(s) ?? false, s)
const loaded = (page) => textIs(page, 'a', '320 by 240 pixels, at 40, 30')
const colour = (page, value) =>
  page.evaluate((v) => {
    const probe = document.createElement('i')
    probe.style.color = v
    document.getElementById('root').append(probe)
    const c = getComputedStyle(probe).color
    probe.remove()
    return c
  }, value)

describe(`ImageCropper (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every control named (${colorScheme})`, async () => {
      const m = await mount('image-cropper', { colorScheme, viewport: { width: 640, height: 1200 } })
      await loaded(m.page)
      await assertClean(assert, m)
      await m.close()
    })

  it('starts the crop once the image loads: four fifths of it, or the largest square at a ratio', async () => {
    const m = await open()
    await loaded(m.page)
    await textIs(m.page, 'sq', '240 by 240 pixels, at 80, 30')
    assert.equal(await m.page.getAttribute('#a', 'aria-busy'), null)
    await outputIs(m.page, 'change', 'image-load:40,30,320,240')
    await outputIs(m.page, 'commit', 'image-load:40,30,320,240')
    // 그림 화소 하나가 CSS 화소 하나: 선택은 뷰포트 안쪽(여백 14px)에서 40, 30에 320×240으로 놓인다
    const box = await rect(m.page, sel('a'))
    const frame = await rect(m.page, '#a [data-tobi=image-cropper-viewport]')
    assert.equal(Math.round(box.left - frame.left), 54)
    assert.equal(Math.round(box.top - frame.top), 44)
    assert.equal(Math.round(box.width), 320)
    assert.equal(Math.round(box.height), 240)
    await m.close()
  })

  it('exposes a named group with the image, the crop, four corner sliders and the zoom', async () => {
    const m = await open()
    await loaded(m.page)
    const tree = await m.page.locator('#a').ariaSnapshot()
    assert.match(tree, /- group "Profile photo"/)
    assert.match(tree, /- img "Four coloured squares"/)
    assert.match(tree, /- slider "Crop"/)
    for (const corner of ['Top left corner', 'Top right corner', 'Bottom right corner', 'Bottom left corner']) assert.match(tree, new RegExp(`- slider "${corner}"`))
    assert.match(tree, /- slider "Zoom"/)
    assert.equal(await m.page.getAttribute(sel('a'), 'aria-roledescription'), 'crop area')
    assert.equal(await m.page.getAttribute(handle('a', 'se'), 'aria-valuenow'), '320')
    await m.close()
  })

  it('moves the crop with arrows, ten times as far with Shift, behind a visible focus ring', async () => {
    const m = await open()
    await loaded(m.page)
    assert.equal(await styleOf(m.page, sel('a'), 'outline-style'), 'none')
    await tabTo(m.page, sel('a'))
    assert.ok(await outlined(m.page), 'the crop shows a focus ring')
    const before = await rect(m.page, sel('a'))
    await m.page.keyboard.press('ArrowRight')
    await textIs(m.page, 'a', '320 by 240 pixels, at 41, 30')
    await m.page.keyboard.press('Shift+ArrowDown')
    await textIs(m.page, 'a', '320 by 240 pixels, at 41, 40')
    await outputIs(m.page, 'change', 'step-key:41,40,320,240')
    await outputIs(m.page, 'commit', 'step-key:41,40,320,240')
    const now = await rect(m.page, sel('a'))
    assert.equal(Math.round(now.left - before.left), 1)
    assert.equal(Math.round(now.top - before.top), 10)
    await m.close()
  })

  it('resizes from a focused corner with arrows, and the corner follows', async () => {
    const m = await open()
    await loaded(m.page)
    await tabTo(m.page, sel('a'))
    await m.page.keyboard.press('Tab')
    assert.ok(await focusedIs(m.page, handle('a', 'nw')), 'the next tab stop is the top left corner')
    assert.ok(await outlined(m.page), 'the corner shows a focus ring')
    await m.page.keyboard.press('Tab')
    await m.page.keyboard.press('Tab')
    assert.ok(await focusedIs(m.page, handle('a', 'se')))
    await m.page.keyboard.press('Shift+ArrowRight')
    await m.page.keyboard.press('ArrowDown')
    await textIs(m.page, 'a', '330 by 241 pixels, at 40, 30')
    const box = await rect(m.page, sel('a'))
    const corner = await rect(m.page, handle('a', 'se'))
    assert.ok(Math.abs(corner.left + corner.width / 2 - box.right) <= 1, 'corner on the right edge')
    assert.ok(Math.abs(corner.top + corner.height / 2 - box.bottom) <= 1, 'corner on the bottom edge')
    await m.close()
  })

  it('keeps the aspect ratio while a corner resizes', async () => {
    const m = await open()
    await textIs(m.page, 'sq', '240 by 240 pixels, at 80, 30')
    await tabTo(m.page, handle('sq', 'se'))
    await m.page.keyboard.press('Shift+ArrowRight')
    await m.page.waitForFunction((s) => !document.querySelector(s).getAttribute('aria-valuetext').startsWith('240 by'), sel('sq'), { timeout: 5000 })
    const [w, h] = await sizeOf(m.page, 'sq')
    assert.ok(w > 240, `wider (${w})`)
    assert.ok(Math.abs(w - h) <= 1, `still square (${w} by ${h})`)
    await m.close()
  })

  it('zooms with plus and minus on the crop, and with the zoom slider', async () => {
    const m = await open()
    await loaded(m.page)
    await tabTo(m.page, sel('a'))
    await m.page.keyboard.press('+')
    await textStarts(m.page, 'a', '256 by 192 pixels')
    await m.page.keyboard.press('-')
    await textIs(m.page, 'a', '320 by 240 pixels, at 40, 30')
    await tabTo(m.page, zoom('a'))
    assert.ok(await outlined(m.page), 'the zoom slider shows a focus ring')
    await m.page.keyboard.press('End')
    await textStarts(m.page, 'a', '40 by 30 pixels')
    await m.page.waitForFunction(() => document.querySelector('#change').textContent.startsWith('zoom-input:'), null, { timeout: 5000 })
    await m.page.keyboard.press('Home')
    await textIs(m.page, 'a', '400 by 300 pixels, at 0, 0')
    await m.close()
  })

  it('drags the crop and its corners, showing the thirds only while dragging', async () => {
    const m = await open()
    await loaded(m.page)
    const grid = '#a [data-tobi=image-cropper-grid]'
    assert.equal(await styleOf(m.page, grid, 'opacity'), '0')
    const box = await rect(m.page, sel('a'))
    const x = box.left + box.width / 2
    const y = box.top + box.height / 2
    await m.page.mouse.move(x, y)
    await m.page.mouse.down()
    await m.page.mouse.move(x + 30, y + 20, { steps: 8 })
    await styleIs(m.page, grid, 'opacity', '1')
    assert.ok(await m.page.evaluate(() => document.querySelector('#a').hasAttribute('data-dragging')))
    await textIs(m.page, 'a', '320 by 240 pixels, at 70, 50')
    await m.page.mouse.up()
    await styleIs(m.page, grid, 'opacity', '0')
    await outputIs(m.page, 'commit', 'drag:70,50,320,240')
    // 손잡이는 24px 렌즈지만 44pt 안 어디를 잡아도 끌린다: 가운데에서 16px 비켜 잡는다
    const corner = await rect(m.page, handle('a', 'se'))
    assert.ok(corner.width <= 30, `the lens is small (${corner.width})`)
    const cx = corner.left + corner.width / 2 + 16
    const cy = corner.top + corner.height / 2 + 16
    await m.page.mouse.move(cx, cy)
    await m.page.mouse.down()
    await m.page.mouse.move(cx - 40, cy - 20, { steps: 8 })
    await m.page.mouse.up()
    await textIs(m.page, 'a', '280 by 220 pixels, at 70, 50')
    await m.close()
  })

  it('submits the crop as JSON under its name, and leaves a disabled cropper out', async () => {
    const m = await open()
    await loaded(m.page)
    const form = () =>
      m.page.evaluate(() => {
        const data = new FormData(document.querySelector('#f'))
        return { crop: data.get('crop'), off: data.has('off') }
      })
    let sent = await form()
    assert.deepEqual(JSON.parse(sent.crop), { x: 40, y: 30, width: 320, height: 240, rotation: 0, flipX: false, flipY: false })
    assert.equal(sent.off, false)
    await tabTo(m.page, sel('a'))
    await m.page.keyboard.press('ArrowLeft')
    await textIs(m.page, 'a', '320 by 240 pixels, at 39, 30')
    // 바깥 상태(onCropChange)로 다시 그려도 값이 남는다
    await outputIs(m.page, 'change', 'step-key:39,30,320,240')
    sent = await form()
    assert.equal(JSON.parse(sent.crop).x, 39)
    // 잠긴 자르개는 초점도 받지 않는다
    await m.page.waitForFunction((s) => document.querySelector(s)?.hasAttribute('aria-valuetext'), sel('off'), { timeout: 5000 })
    assert.equal(await m.page.getAttribute(sel('off'), 'tabindex'), null)
    assert.equal(await m.page.getAttribute(handle('off', 'se'), 'tabindex'), null)
    assert.equal(await m.page.$('#off [data-tobi=image-cropper-zoom]'), null)
    await m.close()
  })

  it('keeps the picture and the arrows physical right to left, with the zoom slider mirrored', async () => {
    for (const [dir, side] of [
      ['ltr', 'left'],
      ['rtl', 'right'],
    ]) {
      const m = await open({ dir })
      await loaded(m.page)
      const frame = await rect(m.page, '#a [data-tobi=image-cropper-viewport]')
      const before = await rect(m.page, sel('a'))
      assert.equal(Math.round(before.left - frame.left), 54, dir)
      assert.equal(await sideOf(m.page, '#a [data-tobi=image-cropper-out]', '#a [data-tobi=image-cropper-in]'), side, dir)
      await tabTo(m.page, sel('a'))
      await m.page.keyboard.press('ArrowRight')
      await textIs(m.page, 'a', '320 by 240 pixels, at 41, 30')
      assert.equal(Math.round((await rect(m.page, sel('a'))).left - before.left), 1, dir)
      await m.close()
    }
  })

  it('draws the corners in glass, unless glass is off', async () => {
    const m = await open()
    await loaded(m.page)
    await m.page.waitForFunction(() => document.querySelectorAll('#a [data-tobi=image-cropper-handle][data-tobiglass]').length === 4, null, { timeout: 5000 })
    assert.equal(await m.page.evaluate(() => document.querySelectorAll('#sq [data-tobiglass]').length), 0)
    // 유리가 없으면 흰 점
    assert.equal(await styleOf(m.page, handle('sq', 'se'), 'background-color'), 'rgb(255, 255, 255)')
    await m.close()
  })

  it('animates the corners and the grid, but not under reduced motion', async () => {
    const m = await open()
    await loaded(m.page)
    assert.ok(parseFloat(await styleOf(m.page, handle('a', 'se'), 'transition-duration')) > 0)
    assert.ok(parseFloat(await styleOf(m.page, '#a [data-tobi=image-cropper-grid]', 'transition-duration')) > 0)
    await m.close()
    const still = await open({ reducedMotion: 'reduce' })
    await loaded(still.page)
    assert.equal(parseFloat(await styleOf(still.page, handle('a', 'se'), 'transition-duration')), 0)
    assert.equal(parseFloat(await styleOf(still.page, '#a [data-tobi=image-cropper-grid]', 'transition-duration')), 0)
    await still.close()
  })

  if (ENGINE === 'chromium')
    // 강제 색은 Playwright가 Chromium에서만 흉내 낸다
    it('outlines the crop in the highlight colour in forced colours, without the dimming', async () => {
      const m = await open({ forcedColors: 'active' })
      await loaded(m.page)
      assert.equal(await styleOf(m.page, sel('a'), 'border-top-color'), await colour(m.page, 'Highlight'))
      assert.equal(await styleOf(m.page, sel('a'), 'border-top-width'), '2px')
      assert.equal(await styleOf(m.page, sel('a'), 'box-shadow'), 'none')
      await m.close()
    })
})
