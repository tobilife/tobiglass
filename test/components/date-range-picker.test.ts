// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { DateRangePicker } from '../../src/react/date-range-picker'
import { attrsOf, body, count, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const ROOT = 'data-tobi="date-range-picker"'
const TRIGGER = 'data-tobi="date-range-picker-trigger"'
const PANEL = 'data-tobi="date-range-picker-calendar"'
const base = { locale: 'en-US', today: '2026-10-12', defaultValue: ['2026-10-16', '2026-10-20'] as [string, string] }
const inputs = (html: string) => [...html.matchAll(/<input[^>]*data-tobi="date-range-picker-input"[^>]*>/g)].map((m) => attrsOf(m[0], 'data-tobi'))
const hidden = (html: string) => [...html.matchAll(/<input[^>]*type="hidden"[^>]*>/g)].map((m) => attrsOf(m[0], 'type'))

describe('DateRangePicker', () => {
  it('is a range date picker with a start and an end input, named, showing the range typed out', () => {
    const html = body(h(DateRangePicker, base))
    expect(attrsOf(html, ROOT)).toMatchObject({ 'data-mode': 'range', 'data-variant': 'fields' })
    const [start, end] = inputs(html)
    expect(start).toMatchObject({ type: 'text', 'aria-label': 'Start date', value: '10/16/2026' })
    expect(end).toMatchObject({ type: 'text', 'aria-label': 'End date', value: '10/20/2026' })
    // 사이의 줄표는 읽지 않는다
    expect(html).toMatch(/data-tobi="date-range-picker-dash"[^>]*aria-hidden="true"|aria-hidden="true"[^>]*data-tobi="date-range-picker-dash"/)
  })

  it('takes its own input names', () => {
    const [start, end] = inputs(body(h(DateRangePicker, { ...base, startLabel: 'Check-in', endLabel: 'Check-out' })))
    expect(start?.['aria-label']).toBe('Check-in')
    expect(end?.['aria-label']).toBe('Check-out')
  })

  it('has a collapsed dialog trigger named by the dates chosen', () => {
    const html = body(h(DateRangePicker, base))
    expect(tagOf(html, TRIGGER)).toBe('button')
    const t = attrsOf(html, TRIGGER)
    expect(t).toMatchObject({ type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' })
    expect(t['aria-label']).toMatch(/^Choose dates, .*October 16, 2026 to .*October 20, 2026$/)
    expect(html).toMatch(/data-tobi="date-range-picker-trigger"[^>]*><svg[^>]*aria-hidden="true"/)
  })

  it('as one button, writes the range in it and keeps that text in its name', () => {
    const html = body(h(DateRangePicker, { ...base, variant: 'button' }))
    expect(inputs(html)).toHaveLength(0)
    expect(attrsOf(html, ROOT)['data-variant']).toBe('button')
    expect(attrsOf(html, TRIGGER)['aria-label']).toBe('Choose dates, Oct 16 – 20, 2026')
    expect(html).toMatch(/<span>Oct 16 – 20, 2026<\/span>/)
    const empty = body(h(DateRangePicker, { locale: 'en-US', variant: 'button', label: 'Pick a stay' }))
    expect(attrsOf(empty, TRIGGER)['aria-label']).toBe('Pick a stay')
    expect(empty).toMatch(/<span>Pick a stay<\/span>/)
  })

  it('submits both ends as ISO dates, under startName and endName or both under name', () => {
    const split = hidden(body(h(DateRangePicker, { ...base, startName: 'from', endName: 'to' })))
    expect(split.map((a) => [a.name, a.value])).toEqual([
      ['from', '2026-10-16'],
      ['to', '2026-10-20'],
    ])
    const one = hidden(body(h(DateRangePicker, { ...base, name: 'stay' })))
    expect(one.map((a) => [a.name, a.value])).toEqual([
      ['stay', '2026-10-16'],
      ['stay', '2026-10-20'],
    ])
    // 보이는 칸은 폼에 가지 않는다
    expect(inputs(body(h(DateRangePicker, { ...base, name: 'stay' }))).every((a) => !('name' in a))).toBe(true)
  })

  it('renders no calendar while closed, and a named dialog of two month grids and presets while open', () => {
    expect(body(h(DateRangePicker, base))).not.toContain(PANEL)
    const html = body(h(DateRangePicker, { ...base, defaultOpen: true, presets: [{ label: 'Long weekend', value: ['2026-10-23', '2026-10-26'] }] }))
    expect(attrsOf(html, PANEL)).toMatchObject({ role: 'dialog', 'aria-label': 'Choose dates' })
    expect(attrsOf(html, TRIGGER)['aria-expanded']).toBe('true')
    expect(count(html, 'role="grid"')).toBe(2)
    expect(html).toContain('aria-label="October 2026"')
    expect(html).toContain('aria-label="November 2026"')
    expect(attrsOf(html, 'aria-label="Previous month"')).toMatchObject({ type: 'button', 'data-tobi': 'date-range-picker-step' })
    expect(attrsOf(html, 'aria-label="Next month"')).toMatchObject({ type: 'button', 'data-tobi': 'date-range-picker-step' })
    expect(attrsOf(html, 'data-value="2026-10-16"')).toHaveProperty('data-range-start')
    expect(attrsOf(html, 'data-value="2026-10-18"')).toHaveProperty('data-range-middle')
    expect(attrsOf(html, 'data-value="2026-10-20"')).toHaveProperty('data-range-end')
    expect(attrsOf(html, 'data-tobi="date-range-picker-preset"')).toMatchObject({ type: 'button', 'aria-pressed': 'false' })
    expect(html).toMatch(/data-tobi="date-range-picker-preset"[^>]*>Long weekend</)
  })

  it('shows one month when asked', () => {
    expect(count(body(h(DateRangePicker, { ...base, defaultOpen: true, months: 1 })), 'role="grid"')).toBe(1)
  })

  it('disables its inputs and trigger when disabled', () => {
    const html = body(h(DateRangePicker, { ...base, disabled: true }))
    expect(attrsOf(html, ROOT)).toHaveProperty('data-disabled')
    expect(attrsOf(html, TRIGGER)).toHaveProperty('disabled')
    expect(inputs(html).every((a) => 'disabled' in a)).toBe(true)
  })

  it('puts its stylesheet in the head once, with wells, 44pt targets, glass popup motion and the preference rules', () => {
    const html = page(h(DateRangePicker, base), h(DateRangePicker, base))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-date-range-picker')).toHaveLength(1)
    expect(html.slice(html.indexOf('</head>'))).not.toContain('[data-tobi=date-range-picker]')
    expect(head).toMatch(/\[data-tobi=date-range-picker-input\]\{[^}]*background:var\(--tobi-well\)/)
    expect(head).toMatch(/\[data-tobi=date-range-picker-trigger\]\{[^}]*min-width:44px;height:44px/)
    expect(head).toMatch(/\[data-slot=calendar-day\]\{[^}]*width:var\(--calendar-cell,44px\);height:var\(--calendar-cell,44px\)/)
    expect(head).toMatch(/\[data-tobi=date-range-picker-preset\]\{[^}]*min-height:44px/)
    expect(head).toMatch(/date-range-picker-step\]:dir\(rtl\) svg\{scale:-1 1\}/)
    expect(head).toMatch(/\[data-range-end\]:not\(\[data-range-start\]\)\{border-start-start-radius:0;border-end-start-radius:0\}/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{\[data-tobi=date-range-picker-calendar\]\{transition:opacity \.15s\}/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=date-range-picker-input\]\{background:Canvas\}\[data-tobi=date-range-picker-calendar\]\{--glass-tint:Canvas/)
    expect(head).toMatch(/forced-colors:active\)\{\[data-tobi=date-range-picker-calendar\]\{border:1px solid CanvasText\}/)
  })
})
