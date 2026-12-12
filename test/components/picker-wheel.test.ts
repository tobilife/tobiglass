// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { PickerWheel } from '../../src/react/picker-wheel'
import { attrsOf, body, count, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const ROOT = 'data-tobi="picker-wheel"'
const HOURS = ['01', '02', '03', '04', '05', '06']
const row = (value: string): string => `data-value="${value}"`

describe('PickerWheel', () => {
  it('is a vertical listbox named by its aria-label, never a tab stop itself', () => {
    const html = body(h(PickerWheel, { 'aria-label': 'Hour', options: HOURS, defaultValue: '03' }))
    expect(tagOf(html, ROOT)).toBe('div')
    expect(attrsOf(html, ROOT)).toMatchObject({ role: 'listbox', 'aria-label': 'Hour', 'aria-orientation': 'vertical', tabindex: '-1' })
    expect(attrsOf(html, ROOT)).not.toHaveProperty('aria-multiselectable')
  })

  it('renders one option per entry, the chosen one selected and holding the only tab stop', () => {
    const html = body(h(PickerWheel, { 'aria-label': 'Hour', options: HOURS, defaultValue: '03' }))
    expect(count(html, 'role="option"')).toBe(6)
    expect(attrsOf(html, row('03'))).toMatchObject({ role: 'option', 'aria-selected': 'true', tabindex: '0' })
    expect(attrsOf(html, row('03'))).toHaveProperty('data-selected')
    for (const other of ['01', '02', '04', '05', '06']) expect(attrsOf(html, row(other))).toMatchObject({ 'aria-selected': 'false', tabindex: '-1' })
    expect(html).toMatch(/data-value="03"[^>]*>03<\/div>/)
    // 위에서 아래로, 준 순서대로
    expect(html.indexOf(row('01'))).toBeLessThan(html.indexOf(row('06')))
  })

  it('takes options with their own label and disabled ones', () => {
    const html = body(
      h(PickerWheel, {
        'aria-label': 'Size',
        options: [{ value: 's', label: 'Small' }, { value: 'm', label: 'Medium', disabled: true }, 'l'],
        defaultValue: 's',
      }),
    )
    expect(html).toMatch(/data-value="s"[^>]*>Small<\/div>/)
    expect(attrsOf(html, row('m'))).toMatchObject({ 'aria-disabled': 'true' })
    expect(attrsOf(html, row('m'))).toHaveProperty('data-disabled')
    expect(html).toMatch(/data-value="l"[^>]*>l<\/div>/)
  })

  it('gives the first option the tab stop when nothing is chosen', () => {
    const html = body(h(PickerWheel, { 'aria-label': 'Hour', options: HOURS }))
    expect(attrsOf(html, row('01'))).toMatchObject({ tabindex: '0', 'aria-selected': 'false' })
    expect(count(html, 'aria-selected="true"')).toBe(0)
  })

  it('submits the chosen value under its name from a hidden field outside the list', () => {
    const html = body(h(PickerWheel, { 'aria-label': 'Hour', options: HOURS, defaultValue: '05', name: 'hour' }))
    expect(attrsOf(html, 'name="hour"')).toMatchObject({ 'aria-hidden': 'true', tabindex: '-1' })
    expect(html).toMatch(/<textarea[^>]*name="hour"[^>]*>05<\/textarea>/)
  })

  it('marks a disabled wheel and its options', () => {
    const html = body(h(PickerWheel, { 'aria-label': 'Hour', options: HOURS, defaultValue: '03', disabled: true }))
    expect(attrsOf(html, ROOT)['aria-disabled']).toBe('true')
    expect(attrsOf(html, row('03'))['aria-disabled']).toBe('true')
  })

  it('puts its stylesheet in the head once, with snapping 44px rows, reduced motion, transparency and forced colours rules', () => {
    const html = page(h(PickerWheel, { 'aria-label': 'a', options: HOURS }), h(PickerWheel, { 'aria-label': 'b', options: HOURS }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-picker-wheel')).toHaveLength(1)
    expect(head).toMatch(/\[data-tobi=picker-wheel\]\{[^}]*scroll-snap-type:y mandatory/)
    expect(head).toMatch(/\[data-tobi=picker-wheel\] \[role=option\]\{[^}]*height:44px[^}]*scroll-snap-align:center/)
    // 움직임 줄이기: 줄 바뀜 전환 없이, 한 번 쓸어도 한 줄씩
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{\[data-tobi=picker-wheel\] \[role=option\]\{transition:none;scroll-snap-stop:always/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=picker-wheel\]\{background:Canvas/)
    expect(head).toMatch(/forced-colors:active\)\{\[data-tobi=picker-wheel\]\{border-color:CanvasText;-webkit-mask-image:none;mask-image:none/)
  })
})
