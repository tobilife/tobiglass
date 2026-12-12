import assert from 'node:assert/strict'
import { after, describe, it } from 'node:test'

import { assertClean, hasFocusRing, sideOf, tabTo } from '../lib/a11y.mjs'
import { ENGINE, mount, shutdown } from '../lib/mount.mjs'

after(shutdown)

const ROOT = '[data-tobi=file-drop]'
const ZONE = '[data-tobi=file-drop-zone]'
const BUTTON = '[data-tobi=file-drop-button]'
const ITEM = '[data-tobi=file-drop-item]'
const ERRORS = '[data-tobi=file-drop-errors]'

/**
 * 끌기 이벤트 하나를 자리에 보낸다. DragEvent 생성자가 dataTransfer를 받지 않는 엔진이 있어
 * 일반 Event에 dataTransfer를 붙인다 (자리는 그것만 읽는다).
 */
const fire = (page, type, files) =>
  page.evaluate(
    ([s, type, files]) => {
      const data = new DataTransfer()
      for (const f of files) data.items.add(new File([new Uint8Array(f.size ?? 100)], f.name, { type: f.type }))
      const event = new Event(type, { bubbles: true, cancelable: true })
      Object.defineProperty(event, 'dataTransfer', { value: data })
      document.querySelector(s).dispatchEvent(event)
      return event.defaultPrevented
    },
    [ZONE, type, files],
  )
const PNG = { name: 'a.png', type: 'image/png', size: 500 }
const names = (page, list) =>
  page.waitForFunction(([s, n]) => JSON.stringify([...document.querySelectorAll(`${s} [data-tobi=file-drop-name]`)].map((e) => e.textContent)) === JSON.stringify(n), [ROOT, list], { timeout: 5000 })
/** 폼이 보낼 파일 이름들 */
const formIs = (page, list) =>
  page.waitForFunction(
    (n) =>
      JSON.stringify(
        new FormData(document.getElementById('f'))
          .getAll('files')
          .filter((f) => f instanceof File && f.name)
          .map((f) => f.name),
      ) === JSON.stringify(n),
    list,
    { timeout: 5000 },
  )
const focused = (page, s, text) =>
  page.waitForFunction(([s, t]) => !!document.activeElement?.matches(s) && (t === undefined || document.activeElement.textContent.includes(t)), [s, text], { timeout: 5000 })
const zoneHas = (page, attrs, not = []) =>
  page.waitForFunction(([s, a, n]) => a.every((x) => document.querySelector(s).hasAttribute(x)) && n.every((x) => !document.querySelector(s).hasAttribute(x)), [ZONE, attrs, not], { timeout: 5000 })
const probe = (page, color) =>
  page.evaluate((c) => {
    const el = document.createElement('span')
    el.style.color = c
    document.body.append(el)
    const value = getComputedStyle(el).color
    el.remove()
    return value
  }, color)

describe(`FileDrop (${ENGINE})`, () => {
  for (const colorScheme of ['light', 'dark'])
    it(`hydrates cleanly with every control named (${colorScheme})`, async () => {
      const m = await mount('file-drop', { colorScheme })
      await assertClean(assert, m)
      await m.close()
    })

  it('offers a named button described by the hint, over a hidden real file input', async () => {
    const m = await mount('file-drop')
    const button = m.page.getByRole('button', { name: 'Choose files', exact: true })
    assert.equal(await button.count(), 1)
    const described = await button.getAttribute('aria-describedby')
    assert.equal(await m.page.evaluate((id) => document.getElementById(id)?.textContent, described), 'Images or PDFs, up to 2 kB')
    const input = await m.page.evaluate((s) => {
      const el = document.querySelector(`${s} input[type=file]`)
      return { name: el.name, accept: el.accept, multiple: el.multiple, hidden: el.getAttribute('aria-hidden'), tab: el.tabIndex }
    }, ROOT)
    assert.deepEqual(input, { name: 'files', accept: 'image/*,.pdf', multiple: true, hidden: 'true', tab: -1 })
    assert.ok((await button.boundingBox()).height >= 44)
    await m.close()
  })

  it('opens the picker from the keyboard, lists the chosen files and submits them', async () => {
    const m = await mount('file-drop')
    await tabTo(m.page, BUTTON)
    assert.ok(await hasFocusRing(m.page))
    const [chooser] = await Promise.all([m.page.waitForEvent('filechooser', { timeout: 5000 }), m.page.keyboard.press('Enter')])
    assert.ok(chooser.isMultiple())
    await chooser.setFiles([
      { name: 'a.png', mimeType: 'image/png', buffer: Buffer.alloc(300) },
      { name: 'b.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(400) },
    ])
    await names(m.page, ['a.png', 'b.pdf'])
    const tree = await m.page.getByRole('list').last().ariaSnapshot()
    assert.match(tree, /- listitem[\s\S]*a\.png[\s\S]*- button "Remove a\.png"[\s\S]*- listitem[\s\S]*b\.pdf[\s\S]*- button "Remove b\.pdf"/)
    await m.page.waitForFunction(() => document.getElementById('count').textContent === '2', null, { timeout: 5000 })
    await m.page.getByRole('button', { name: 'Upload', exact: true }).click()
    await m.page.waitForFunction(() => document.getElementById('sent').textContent === 'a.png,b.pdf', null, { timeout: 5000 })
    await m.close()
  })

  it('shows whether dragged files would be taken, and clears the state when they leave', async () => {
    const m = await mount('file-drop')
    assert.equal(await m.page.evaluate((s) => getComputedStyle(document.querySelector(s)).borderTopStyle, ZONE), 'dashed')
    await fire(m.page, 'dragenter', [PNG])
    await zoneHas(m.page, ['data-dragging', 'data-drag-accept'], ['data-drag-reject'])
    await m.page.waitForFunction((s) => getComputedStyle(document.querySelector(s)).borderTopStyle === 'solid', ZONE, { timeout: 5000 })
    assert.ok(await m.page.evaluate((s) => document.querySelector(s).hasAttribute('data-dragging'), ROOT))
    await fire(m.page, 'dragleave', [PNG])
    await zoneHas(m.page, [], ['data-dragging', 'data-drag-accept'])
    await fire(m.page, 'dragenter', [{ name: 'notes.txt', type: 'text/plain' }])
    await zoneHas(m.page, ['data-dragging', 'data-drag-reject'], ['data-drag-accept'])
    const danger = await probe(m.page, 'var(--tobi-danger)')
    await m.page.waitForFunction(([s, d]) => getComputedStyle(document.querySelector(s)).borderTopColor === d, [ZONE, danger], { timeout: 5000 })
    await fire(m.page, 'dragleave', [])
    await zoneHas(m.page, [], ['data-dragging', 'data-drag-reject'])
    await m.close()
  })

  it('keeps dropped files that pass, says why the others were refused, and submits the kept ones', async () => {
    const m = await mount('file-drop')
    assert.ok(await fire(m.page, 'drop', [PNG, { name: 'big.png', type: 'image/png', size: 5000 }, { name: 'notes.txt', type: 'text/plain' }]))
    await names(m.page, ['a.png'])
    await m.page.locator(ERRORS).waitFor({ timeout: 5000 })
    const errors = await m.page.locator(`${ERRORS} li`).allTextContents()
    assert.equal(errors.length, 2)
    assert.match(errors[0], /^big\.png is larger than 2\s?kB\.$/)
    assert.equal(errors[1], "notes.txt isn't a type this takes.")
    // 단추의 설명에 이유가 들어간다
    const described = await m.page.locator(BUTTON).getAttribute('aria-describedby')
    assert.equal(described.split(' ').length, 2)
    const text = await m.page.evaluate((ids) => ids.split(' ').map((id) => document.getElementById(id)?.textContent ?? `(no #${id})`).join(' '), described)
    assert.match(text, /big\.png is larger/, `${text} changes=${await m.page.evaluate(() => JSON.stringify(window.__changes))}`)
    // 화면 낭독기는 받은 것과 거절된 이유를 한 번에 듣는다
    await m.page.waitForFunction(() => {
      const text = document.querySelector('[data-ui-sdk-announcer=""]')?.textContent ?? ''
      return text.includes('a.png added.') && text.includes('big.png is larger') && text.includes('notes.txt')
    }, null, { timeout: 5000 })
    await formIs(m.page, ['a.png'])
    // 다음에 받은 파일은 지난 이유를 지운다
    await fire(m.page, 'drop', [{ name: 'c.pdf', type: 'application/pdf', size: 800 }])
    await names(m.page, ['a.png', 'c.pdf'])
    await m.page.locator(ERRORS).waitFor({ state: 'detached', timeout: 5000 })
    assert.equal(await m.page.locator(BUTTON).getAttribute('aria-describedby'), described.split(' ')[0])
    await formIs(m.page, ['a.png', 'c.pdf'])
    await m.close()
  })

  it('moves through the list with the arrows and removes the focused file with Delete', async () => {
    const m = await mount('file-drop')
    await fire(m.page, 'drop', [PNG, { name: 'b.pdf', type: 'application/pdf' }, { name: 'c.png', type: 'image/png' }])
    await names(m.page, ['a.png', 'b.pdf', 'c.png'])
    await tabTo(m.page, ITEM)
    await focused(m.page, ITEM, 'a.png')
    assert.ok(await hasFocusRing(m.page))
    await m.page.keyboard.press('ArrowDown')
    await focused(m.page, ITEM, 'b.pdf')
    await m.page.keyboard.press('Delete')
    await names(m.page, ['a.png', 'c.png'])
    // 다음 줄로 간다
    await focused(m.page, ITEM, 'c.png')
    await formIs(m.page, ['a.png', 'c.png'])
    await m.page.keyboard.press('Home')
    await focused(m.page, ITEM, 'a.png')
    await m.close()
  })

  it('removes a file with its × button, which has a 44 point target', async () => {
    const m = await mount('file-drop')
    await fire(m.page, 'drop', [PNG])
    const remove = m.page.getByRole('button', { name: 'Remove a.png', exact: true })
    const hit = await remove.evaluate((el) => {
      const r = el.getBoundingClientRect()
      const before = getComputedStyle(el, '::before')
      return { width: r.width - parseFloat(before.left) - parseFloat(before.right), height: r.height - parseFloat(before.top) - parseFloat(before.bottom), visible: r.width }
    })
    assert.ok(hit.width >= 44 && hit.height >= 44, JSON.stringify(hit))
    assert.ok(hit.visible < 44)
    await remove.click()
    await names(m.page, [])
    await formIs(m.page, [])
    await m.page.waitForFunction(() => document.getElementById('count').textContent === '0', null, { timeout: 5000 })
    await m.close()
  })

  it('puts the × at the end of each row in the reading direction', async () => {
    for (const [dir, side] of [
      ['ltr', 'left'],
      ['rtl', 'right'],
    ]) {
      const m = await mount('file-drop', { dir })
      await fire(m.page, 'drop', [PNG])
      await names(m.page, ['a.png'])
      assert.equal(await sideOf(m.page, '[data-tobi=file-drop-name]', '[data-tobi=file-drop-remove]'), side, dir)
      await m.close()
    }
  })

  it('drops the zone transition under reduced motion', async () => {
    const property = async (reducedMotion) => {
      const m = await mount('file-drop', { reducedMotion })
      const value = await m.page.evaluate((s) => getComputedStyle(document.querySelector(s)).transitionProperty, ZONE)
      await m.close()
      return value
    }
    assert.equal(await property('reduce'), 'none')
    assert.match(await property('no-preference'), /border-color/)
  })

  if (ENGINE === 'chromium')
    it('draws the zone in the text colour and a dragged-over zone in the highlight colour in forced colours', async () => {
      const m = await mount('file-drop', { forcedColors: 'active' })
      const [text, highlight] = [await probe(m.page, 'CanvasText'), await probe(m.page, 'Highlight')]
      assert.notEqual(text, highlight)
      assert.equal(await m.page.evaluate((s) => getComputedStyle(document.querySelector(s)).borderTopColor, ZONE), text)
      await fire(m.page, 'dragenter', [PNG])
      await m.page.waitForFunction(([s, h]) => getComputedStyle(document.querySelector(s)).borderTopColor === h, [ZONE, highlight], { timeout: 5000 })
      await m.close()
    })
})
