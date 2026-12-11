// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Gauge } from '../../src/react/gauge'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const gauge = (props: Record<string, unknown>): string => body(h(Gauge, { value: 50, ...props } as never))
const toneOf = (props: Record<string, unknown>): string | undefined => attrsOf(gauge({ 'aria-label': 'x', ...props }), 'data-tobi="gauge"')['data-tone']

describe('Gauge', () => {
  it('is a meter with its range and a read-out value', () => {
    const a = attrsOf(gauge({ value: 72, 'aria-label': 'CPU' }), 'data-tobi="gauge"')
    expect(a).toMatchObject({ role: 'meter', 'aria-valuenow': '72', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuetext': '72%', 'aria-label': 'CPU' })
  })

  it('draws a hidden 270 degree dial whose arc is as long as the value', () => {
    const html = gauge({ value: 72, 'aria-label': 'x' })
    expect(attrsOf(html, 'viewBox="0 0 100 100"')['aria-hidden']).toBe('true')
    expect(count(html, '<path')).toBe(2)
    const track = attrsOf(html, 'data-tobi="gauge-track"')
    const arc = attrsOf(html, 'data-tobi="gauge-arc"')
    // 둘은 같은 호이고, 값의 호만 길이(pathLength 100)를 잰다
    expect(arc.d).toBe(track.d)
    expect(arc.pathLength).toBe('100')
    expect(arc.style).toContain('stroke-dasharray:72 100')
    expect(attrsOf(gauge({ value: 30, min: 20, max: 40, 'aria-label': 'x' }), 'data-tobi="gauge-arc"').style).toContain('stroke-dasharray:50 100')
  })

  it('hides the arc at zero so the round cap does not leave a dot', () => {
    expect(attrsOf(gauge({ value: 0, 'aria-label': 'x' }), 'data-tobi="gauge-arc"').style).toContain('opacity:0')
    expect(attrsOf(gauge({ value: 1, 'aria-label': 'x' }), 'data-tobi="gauge-arc"').style).not.toContain('opacity')
  })

  it('writes the value in the centre, hidden from screen readers which read aria-valuetext', () => {
    const html = gauge({ value: 72, 'aria-label': 'x' })
    expect(attrsOf(html, 'data-slot="meter-value"')['aria-hidden']).toBe('true')
    expect(html).toMatch(/data-slot="meter-value"[^>]*>72%</)
    // 가운데 글자는 다이얼 안에 있다
    expect(html).toMatch(/data-tobi="gauge-dial"[^>]*><svg[\s\S]*<\/svg><span[^>]*data-slot="meter-value"/)
  })

  it('takes children for the centre text, also as a state function', () => {
    expect(body(h(Gauge, { value: 40, 'aria-label': 'x' }, 'Forty'))).toMatch(/data-slot="meter-value"[^>]*>Forty</)
    expect(body(h(Gauge, { value: 40, 'aria-label': 'x', children: (s: { value: number }) => `${s.value} rpm` }))).toMatch(/data-slot="meter-value"[^>]*>40 rpm</)
  })

  it('is named by a visible label under the dial', () => {
    const html = gauge({ value: 10, label: 'Memory' })
    const label = attrsOf(html, 'data-slot="meter-label"')
    expect(attrsOf(html, 'data-tobi="gauge"')['aria-labelledby']).toBe(label.id)
    expect(html).toMatch(/data-slot="meter-label"[^>]*>Memory</)
    expect(html.indexOf('data-tobi="gauge-dial"')).toBeLessThan(html.indexOf('data-slot="meter-label"'))
    expect(gauge({ value: 10, 'aria-label': 'x' })).not.toContain('data-slot="meter-label"')
  })

  it('takes its size as a property and keeps a given style', () => {
    const a = attrsOf(gauge({ value: 1, 'aria-label': 'x', size: 160, style: { color: 'red' } }), 'data-tobi="gauge"')
    expect(a.style).toContain('--gauge-size:160px')
    expect(a.style).toContain('color:red')
    expect(a.style).toContain('--meter-value:1%')
    expect(attrsOf(gauge({ value: 1, 'aria-label': 'x' }), 'data-tobi="gauge"').style).not.toContain('--gauge-size')
    expect(gauge({ value: 1, 'aria-label': 'x', size: 90 })).not.toMatch(/\ssize=|\slabel=/)
  })

  it('colours the arc by thresholds as HTML meter does', () => {
    expect(toneOf({})).toBeUndefined()
    const temperature = { low: 60, high: 85, optimum: 0 }
    expect(toneOf({ ...temperature, value: 40 })).toBe('success')
    expect(toneOf({ ...temperature, value: 70 })).toBe('warning')
    expect(toneOf({ ...temperature, value: 92 })).toBe('danger')
    expect(toneOf({ low: 30, high: 70, optimum: 50, value: 90 })).toBe('warning')
  })

  it('puts its stylesheet in the head once, with motion, reduced motion, reduced transparency and forced colours rules', () => {
    const html = page(h(Gauge, { value: 1, 'aria-label': 'a' }), h(Gauge, { value: 2, 'aria-label': 'b' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-gauge')).toHaveLength(1)
    expect(head).toContain('@keyframes tobi-gauge')
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{\[data-tobi=gauge-arc\]\{transition:none;animation:none/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{[^}]*gauge-track/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*gauge-arc\]\{stroke:Highlight/)
  })
})
