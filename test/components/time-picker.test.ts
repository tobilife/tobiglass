// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { TimePicker } from '../../src/react/time-picker'
import { attrsOf, body, count, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const TRIGGER = 'data-tobi="time-picker-trigger"'

describe('TimePicker', () => {
  it('is a button that opens a dialog, named by its label and the chosen time, with no list while closed', () => {
    const html = body(h(TimePicker, { 'aria-label': 'Start', defaultValue: '09:30' }))
    expect(tagOf(html, TRIGGER)).toBe('button')
    expect(attrsOf(html, TRIGGER)).toMatchObject({ type: 'button', 'aria-label': 'Start, 9:30 AM', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' })
    expect(html).toMatch(/data-tobi="time-picker-value"[^>]*>9:30 AM<\/span>/)
    // 닫혀 있으면 목록은 아직 없다
    expect(count(html, 'role="listbox"')).toBe(0)
    expect(count(html, 'role="option"')).toBe(0)
  })

  it('shows its placeholder and the label alone while empty', () => {
    const html = body(h(TimePicker, { 'aria-label': 'End' }))
    expect(attrsOf(html, TRIGGER)['aria-label']).toBe('End')
    expect(attrsOf(html, 'data-tobi="time-picker-value"')).toHaveProperty('data-placeholder')
    expect(html).toContain('>Choose a time</span>')
    const own = body(h(TimePicker, { 'aria-label': 'End', placeholder: 'Any time' }))
    expect(own).toContain('>Any time</span>')
  })

  it('writes the time on the clock it is asked for', () => {
    expect(attrsOf(body(h(TimePicker, { 'aria-label': 'Start', defaultValue: '14:00', hourCycle: 24 })), TRIGGER)['aria-label']).toBe('Start, 14:00')
    expect(attrsOf(body(h(TimePicker, { 'aria-label': 'Start', defaultValue: '14:00', locale: 'en-GB' })), TRIGGER)['aria-label']).toBe('Start, 14:00')
    expect(attrsOf(body(h(TimePicker, { 'aria-label': 'Start', defaultValue: '14:00' })), TRIGGER)['aria-label']).toBe('Start, 2:00 PM')
  })

  it('carries a clock icon hidden from assistive technology after the time', () => {
    const html = body(h(TimePicker, { 'aria-label': 'Start', defaultValue: '09:30' }))
    expect(html).toMatch(/time-picker-value"[^>]*>[^<]*<\/span><svg[^>]*aria-hidden="true"/)
  })

  it('submits the time as HH:MM under its name, and nothing when disabled', () => {
    const html = body(h(TimePicker, { 'aria-label': 'Start', name: 'start', defaultValue: '09:30' }))
    expect(attrsOf(html, 'type="hidden"')).toMatchObject({ name: 'start', value: '09:30' })
    const off = body(h(TimePicker, { 'aria-label': 'Start', name: 'start', defaultValue: '09:30', disabled: true }))
    expect(attrsOf(off, 'type="hidden"')).toHaveProperty('disabled')
    expect(attrsOf(off, TRIGGER)).toHaveProperty('disabled')
  })

  it('keeps its own props on the root', () => {
    const html = body(h(TimePicker, { 'aria-label': 'Start', id: 'when', className: 'mine' }))
    expect(attrsOf(html, 'data-tobi="time-picker"')).toMatchObject({ id: 'when', class: 'mine' })
    expect(attrsOf(html, 'data-tobi="time-picker"')).not.toHaveProperty('aria-label')
  })

  it('puts its stylesheet in the head once, with a 44px row, reduced motion, transparency and forced colours rules', () => {
    const html = page(h(TimePicker, { 'aria-label': 'a' }), h(TimePicker, { 'aria-label': 'b' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-time-picker')).toHaveLength(1)
    expect(head).toMatch(/\[data-tobi=time-picker-trigger\]\{[^}]*min-height:46px/)
    expect(head).toMatch(/\[data-tobi=time-picker-list\] \[role=option\]\{min-height:44px/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*\[data-tobi=time-picker-trigger\][^{]*\{transition:none/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^@]*\[data-tobi=time-picker-popup\]:is\(\[data-starting-style\],\[data-ending-style\]\)\{scale:1/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=time-picker-trigger\]\{background:Canvas/)
    expect(head).toMatch(/forced-colors:active\)\{\[data-tobi=time-picker-trigger\],\[data-tobi=time-picker-popup\]\{border:1px solid CanvasText/)
  })
})
