// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { TimeInput } from '../../src/react/time-input'
import { attrsOf, body, count, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const ROOT = 'data-tobi="time-input"'
const seg = (type: string): string => `data-type="${type}"`

describe('TimeInput', () => {
  it('is a group named by its aria-label', () => {
    const html = body(h(TimeInput, { 'aria-label': 'Start', defaultValue: '14:30' }))
    expect(tagOf(html, ROOT)).toBe('div')
    expect(attrsOf(html, ROOT)).toMatchObject({ role: 'group', 'aria-label': 'Start' })
  })

  it('splits the time into named spin buttons, hour, minute and AM/PM, on a 12 hour clock in English', () => {
    const html = body(h(TimeInput, { 'aria-label': 'Start', defaultValue: '14:30' }))
    expect(tagOf(html, seg('hour'))).toBe('input')
    expect(attrsOf(html, seg('hour'))).toMatchObject({ type: 'text', role: 'spinbutton', 'aria-label': 'hour', inputmode: 'numeric', value: '02', 'aria-valuenow': '2', 'aria-valuemin': '1', 'aria-valuemax': '12', autocomplete: 'off' })
    expect(attrsOf(html, seg('minute'))).toMatchObject({ role: 'spinbutton', 'aria-label': 'minute', value: '30', 'aria-valuenow': '30', 'aria-valuemin': '0', 'aria-valuemax': '59' })
    expect(attrsOf(html, seg('dayPeriod'))).toMatchObject({ role: 'spinbutton', 'aria-label': 'AM/PM', inputmode: 'text', value: 'PM' })
    // 읽는 순서: 시, 분, 오전/오후
    expect(html.indexOf(seg('hour'))).toBeLessThan(html.indexOf(seg('minute')))
    expect(html.indexOf(seg('minute'))).toBeLessThan(html.indexOf(seg('dayPeriod')))
  })

  it('hides the text between the segments from assistive technology', () => {
    const html = body(h(TimeInput, { 'aria-label': 'Start', defaultValue: '14:30' }))
    expect(count(html, seg('literal'))).toBe(2)
    expect(attrsOf(html, seg('literal'))['aria-hidden']).toBe('true')
    expect(html).toMatch(/data-type="literal"[^>]*>:<\/span>/)
  })

  it('takes a 24 hour clock from its locale or from hourCycle, and shows seconds on request', () => {
    const gb = body(h(TimeInput, { 'aria-label': 'Start', defaultValue: '14:30', locale: 'en-GB' }))
    expect(count(gb, seg('dayPeriod'))).toBe(0)
    expect(attrsOf(gb, seg('hour'))).toMatchObject({ value: '14', 'aria-valuemin': '0', 'aria-valuemax': '23' })
    const cycle = body(h(TimeInput, { 'aria-label': 'Start', defaultValue: '09:05', hourCycle: 24 }))
    expect(count(cycle, seg('dayPeriod'))).toBe(0)
    expect(attrsOf(cycle, seg('hour')).value).toBe('09')
    const seconds = body(h(TimeInput, { 'aria-label': 'Lap', defaultValue: '09:05:07', granularity: 'second', hourCycle: 24 }))
    expect(attrsOf(seconds, seg('second'))).toMatchObject({ 'aria-label': 'second', value: '07' })
  })

  it('submits the time as HH:MM under its name from a hidden input', () => {
    const html = body(h(TimeInput, { 'aria-label': 'Start', name: 'start', defaultValue: '14:30' }))
    expect(attrsOf(html, 'type="hidden"')).toMatchObject({ name: 'start', value: '14:30' })
    // 칸들은 폼에 따로 가지 않는다
    expect(attrsOf(html, seg('hour'))).not.toHaveProperty('name')
  })

  it('shows dashes in empty segments and marks the group empty', () => {
    const html = body(h(TimeInput, { 'aria-label': 'Start', name: 'start' }))
    expect(attrsOf(html, seg('hour'))).toMatchObject({ value: '', placeholder: '––', 'aria-valuetext': 'Empty' })
    expect(attrsOf(html, seg('hour'))).toHaveProperty('data-empty')
    expect(attrsOf(html, ROOT)).toHaveProperty('data-empty')
    expect(attrsOf(html, 'type="hidden"').value).toBe('')
  })

  it('disables every segment and marks the group', () => {
    const html = body(h(TimeInput, { 'aria-label': 'Start', defaultValue: '14:30', disabled: true }))
    expect(attrsOf(html, ROOT)).toHaveProperty('data-disabled')
    expect(attrsOf(html, seg('hour'))).toHaveProperty('disabled')
    expect(attrsOf(html, seg('minute'))).toHaveProperty('disabled')
  })

  it('puts its stylesheet in the head once, with reduced motion, transparency and forced colours rules', () => {
    const html = page(h(TimeInput, { 'aria-label': 'a' }), h(TimeInput, { 'aria-label': 'b' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-time-input')).toHaveLength(1)
    expect(head).toMatch(/\[data-tobi=time-input\]\{[^}]*min-height:46px/)
    expect(head).toMatch(/\[data-tobi=time-input\] input:focus-visible\{outline:2px solid var\(--tobi-accent\)/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*\[data-tobi=time-input\][^{]*\{transition:none/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=time-input\]\{background:Canvas/)
    expect(head).toMatch(/forced-colors:active\)\{\[data-tobi=time-input\]\{border-color:CanvasText/)
  })
})
