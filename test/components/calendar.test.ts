// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Calendar } from '../../src/react/calendar'
import { attrsOf, body, count, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

// 날짜는 서버의 오늘에 기대지 않는다: 오늘과 로캘을 준다
const base = { locale: 'en-US', today: '2026-10-12', defaultValue: '2026-10-16' }
const day = (date: string) => `data-value="${date}"`
/** 머리줄 칸의 이름들 (aria-label), 순서대로 */
const weekdays = (html: string) => [...html.matchAll(/<th[^>]*aria-label="([^"]*)"/g)].map((m) => m[1])

describe('Calendar', () => {
  it('draws the month as a table grid named by its month, under a heading', () => {
    const html = body(h(Calendar, base))
    expect(attrsOf(html, 'data-tobi="calendar"')['data-slot']).toBe('calendar')
    expect(tagOf(html, 'role="grid"')).toBe('table')
    expect(attrsOf(html, 'role="grid"')['aria-label']).toBe('October 2026')
    expect(html).toMatch(/<h2[^>]*aria-live="polite"[^>]*>October 2026<\/h2>/)
    expect(count(html, 'role="gridcell"')).toBeGreaterThanOrEqual(31)
  })

  it('gives the selected day the one tab stop, a full date name and aria-selected', () => {
    const html = body(h(Calendar, base))
    expect(attrsOf(html, day('2026-10-16'))).toMatchObject({ role: 'gridcell', tabindex: '0', 'aria-selected': 'true', 'aria-label': 'Friday, October 16, 2026' })
    expect(attrsOf(html, day('2026-10-16'))).toHaveProperty('data-selected')
    expect(attrsOf(html, day('2026-10-17'))).toMatchObject({ tabindex: '-1', 'aria-selected': 'false' })
    expect(count(html, 'tabindex="0"')).toBe(1)
    // 오늘은 aria-current로 알린다
    expect(attrsOf(html, day('2026-10-12'))['aria-current']).toBe('date')
    expect(attrsOf(html, day('2026-10-16'))).not.toHaveProperty('aria-current')
  })

  it('starts the week on the locale’s first day, unless weekStartsOn says otherwise', () => {
    expect(weekdays(body(h(Calendar, base)))[0]).toBe('Sunday')
    expect(weekdays(body(h(Calendar, { ...base, locale: 'en-GB' })))[0]).toBe('Monday')
    expect(weekdays(body(h(Calendar, { ...base, weekStartsOn: 1 })))).toEqual(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'])
  })

  it('has named previous and next month buttons with chevrons hidden from screen readers', () => {
    const html = body(h(Calendar, base))
    const steps = [...html.matchAll(/<button[^>]*data-tobi="calendar-step"[^>]*>/g)].map((m) => m[0])
    expect(steps).toHaveLength(2)
    expect(steps[0]).toContain('aria-label="Previous month"')
    expect(steps[1]).toContain('aria-label="Next month"')
    expect(steps.every((s) => s.includes('type="button"'))).toBe(true)
    expect(html).toMatch(/data-tobi="calendar-step"[^>]*><svg[^>]*aria-hidden="true"/)
    const named = body(h(Calendar, { ...base, previousLabel: 'Mois précédent', nextLabel: 'Mois suivant' }))
    expect(named).toContain('aria-label="Mois précédent"')
    expect(named).toContain('aria-label="Mois suivant"')
  })

  it('disables Previous at the month of min', () => {
    const html = body(h(Calendar, { ...base, min: '2026-10-01' }))
    expect(attrsOf(html, 'aria-label="Previous month"')['aria-disabled']).toBe('true')
    expect(attrsOf(html, 'aria-label="Next month"')).not.toHaveProperty('aria-disabled')
  })

  it('shows several months side by side, a grid each', () => {
    const html = body(h(Calendar, { ...base, months: 2 }))
    expect(count(html, 'role="grid"')).toBe(2)
    expect(html).toContain('aria-label="October 2026"')
    expect(html).toContain('aria-label="November 2026"')
    expect(html.indexOf('data-tobi="calendar-months"')).toBeLessThan(html.indexOf('role="grid"'))
  })

  it('marks a range’s start, middle and end, and lets the grid select several', () => {
    const html = body(h(Calendar, { ...base, mode: 'range', defaultValue: ['2026-10-14', '2026-10-18'] }))
    expect(attrsOf(html, 'role="grid"')['aria-multiselectable']).toBe('true')
    expect(attrsOf(html, day('2026-10-14'))).toHaveProperty('data-range-start')
    expect(attrsOf(html, day('2026-10-16'))).toHaveProperty('data-range-middle')
    expect(attrsOf(html, day('2026-10-16'))['aria-selected']).toBe('true')
    expect(attrsOf(html, day('2026-10-18'))).toHaveProperty('data-range-end')
    expect(attrsOf(html, day('2026-10-19'))['aria-selected']).toBe('false')
  })

  it('submits the selection under its name as ISO dates, one hidden input per date, and nothing without a name', () => {
    const one = body(h(Calendar, { ...base, name: 'due' }))
    expect(attrsOf(one, 'type="hidden"')).toMatchObject({ name: 'due', value: '2026-10-16' })
    const range = body(h(Calendar, { ...base, name: 'stay', mode: 'range', defaultValue: ['2026-10-14', '2026-10-18'] }))
    expect([...range.matchAll(/<input[^>]*type="hidden"[^>]*>/g)].map((m) => m[0].match(/value="([^"]*)"/)?.[1])).toEqual(['2026-10-14', '2026-10-18'])
    expect(body(h(Calendar, base))).not.toContain('type="hidden"')
    expect(attrsOf(body(h(Calendar, { ...base, name: 'due', disabled: true })), 'type="hidden"')).toHaveProperty('disabled')
  })

  it('follows a controlled value in its hidden input', () => {
    expect(attrsOf(body(h(Calendar, { ...base, name: 'due', value: '2026-10-20', onValueChange: () => {} })), 'type="hidden"').value).toBe('2026-10-20')
  })

  it('puts its stylesheet in the head once, with 44pt days, a mirrored chevron, logical range ends and the preference rules', () => {
    const html = page(h(Calendar, base), h(Calendar, base))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-calendar')).toHaveLength(1)
    expect(html.slice(html.indexOf('</head>'))).not.toContain('[data-tobi=calendar]')
    expect(head).toMatch(/\[data-slot=calendar-day\]\{[^}]*width:var\(--calendar-cell,44px\);height:var\(--calendar-cell,44px\)/)
    expect(head).toMatch(/\[data-tobi=calendar-step\]\{[^}]*width:44px;height:44px/)
    expect(head).toMatch(/calendar-step\]:dir\(rtl\) svg\{scale:-1 1\}/)
    expect(head).toMatch(/\[data-range-start\]:not\(\[data-range-end\]\)\{border-start-end-radius:0;border-end-end-radius:0\}/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^{]*\[data-slot=calendar-day\][^{]*\{transition:none/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=calendar\]\{--glass-tint:Canvas/)
    expect(head).toMatch(/forced-colors:active\)\{\[data-tobi=calendar\]\{border:1px solid CanvasText\}/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*\[data-selected\],\[data-range-middle\]\)\{background:Highlight;color:HighlightText\}/)
  })
})
