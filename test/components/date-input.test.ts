// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { DateInput } from '../../src/react/date-input'
import { attrsOf, body, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const ROOT = 'data-tobi="date-input"'
const base = { 'aria-label': 'Due date', locale: 'en-US', defaultValue: '2026-10-16' }
/** 칠 수 있는 조각(input)들의 여는 태그, 순서대로 */
const segments = (html: string) => [...html.matchAll(/<input[^>]*data-slot="date-input-segment"[^>]*>/g)].map((m) => attrsOf(m[0], 'data-slot'))

describe('DateInput', () => {
  it('is a group named by its aria-label, in the recessed well', () => {
    const html = body(h(DateInput, base))
    expect(tagOf(html, ROOT)).toBe('div')
    expect(attrsOf(html, ROOT)).toMatchObject({ role: 'group', 'aria-label': 'Due date', 'data-slot': 'date-input' })
  })

  it('has a spinbutton per unit in the locale’s order, named by its unit, with a number keyboard', () => {
    const us = segments(body(h(DateInput, base)))
    expect(us.map((s) => s['data-type'])).toEqual(['month', 'day', 'year'])
    expect(us.map((s) => s['aria-label']?.toLowerCase())).toEqual(['month', 'day', 'year'])
    expect(us.map((s) => s.value)).toEqual(['10', '16', '2026'])
    for (const s of us) expect(s).toMatchObject({ role: 'spinbutton', type: 'text', inputmode: 'numeric', autocomplete: 'off' })
    expect(us[1]).toMatchObject({ 'aria-valuenow': '16', 'aria-valuemin': '1', 'aria-valuemax': '31' })
    const gb = segments(body(h(DateInput, { ...base, locale: 'en-GB' })))
    expect(gb.map((s) => s['data-type'])).toEqual(['day', 'month', 'year'])
  })

  it('hides the separators from screen readers', () => {
    const html = body(h(DateInput, base))
    expect(html).toMatch(/<span[^>]*aria-hidden="true"[^>]*data-type="literal"|<span[^>]*data-type="literal"[^>]*aria-hidden="true"/)
    expect(html).not.toMatch(/<input[^>]*data-type="literal"/)
  })

  it('shows dashes in empty segments and marks the input empty', () => {
    const html = body(h(DateInput, { 'aria-label': 'Birthday', locale: 'en-US' }))
    expect(attrsOf(html, ROOT)).toHaveProperty('data-empty')
    const empty = segments(html)
    expect(empty.map((s) => s.placeholder)).toEqual(['––', '––', '––––'])
    expect(empty.every((s) => (s.value ?? '') === '' && 'data-empty' in s)).toBe(true)
  })

  it('submits the ISO date under its name from a hidden input; the segments submit nothing', () => {
    const html = body(h(DateInput, { ...base, name: 'due' }))
    expect(attrsOf(html, 'type="hidden"')).toMatchObject({ name: 'due', value: '2026-10-16' })
    expect(segments(html).every((s) => !('name' in s))).toBe(true)
  })

  it('adds the time down to the granularity, and submits a date and time', () => {
    const html = body(h(DateInput, { ...base, name: 'at', granularity: 'minute', hourCycle: 24, defaultValue: '2026-10-16T14:30' }))
    const types = segments(html).map((s) => s['data-type'])
    expect(types).toEqual(expect.arrayContaining(['month', 'day', 'year', 'hour', 'minute']))
    expect(attrsOf(html, 'type="hidden"').value).toBe('2026-10-16T14:30')
  })

  it('disables every segment and the hidden input when disabled', () => {
    const html = body(h(DateInput, { ...base, name: 'due', disabled: true }))
    expect(attrsOf(html, ROOT)).toHaveProperty('data-disabled')
    expect(segments(html).every((s) => 'disabled' in s)).toBe(true)
    expect(attrsOf(html, 'type="hidden"')).toHaveProperty('disabled')
  })

  it('marks a date outside min and max invalid', () => {
    const html = body(h(DateInput, { ...base, min: '2026-11-01' }))
    expect(attrsOf(html, ROOT)).toHaveProperty('data-invalid')
    expect(segments(html).every((s) => s['aria-invalid'] === 'true')).toBe(true)
    expect(attrsOf(body(h(DateInput, base)), ROOT)).not.toHaveProperty('data-invalid')
  })

  it('puts its stylesheet in the head once, with a ring on the well and the preference rules', () => {
    const html = page(h(DateInput, base), h(DateInput, { ...base, 'aria-label': 'Other' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-date-input')).toHaveLength(1)
    expect(html.slice(html.indexOf('</head>'))).not.toContain('[data-tobi=date-input]')
    expect(head).toMatch(/\[data-tobi=date-input\]:has\(input:focus-visible\)\{border-color:var\(--tobi-accent\);box-shadow:/)
    expect(head).toMatch(/\[data-tobi=date-input\] input:focus-visible\{background:var\(--tobi-accent\)/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{\[data-tobi=date-input\],\[data-tobi=date-input\] input\{transition:none/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=date-input\]\{background:Canvas/)
    expect(head).toMatch(/forced-colors:active\)\{\[data-tobi=date-input\]\{border-color:CanvasText\}/)
  })
})
