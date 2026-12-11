// @vitest-environment node
import { createElement as h, type ReactElement } from 'react'
import { describe, expect, it } from 'vitest'

import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from '../../src/react/meter'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const meter = (props: Record<string, unknown>, ...children: ReactElement[]): string => body(h(Meter, { value: 50, ...props } as never, ...children))
const toneOf = (props: Record<string, unknown>): string | undefined => attrsOf(meter({ 'aria-label': 'x', ...props }), 'data-tobi="meter"')['data-tone']

describe('Meter', () => {
  it('is a meter with its range and a read-out value', () => {
    const a = attrsOf(meter({ value: 72, 'aria-label': 'Storage' }), 'data-tobi="meter"')
    expect(a).toMatchObject({ role: 'meter', 'aria-valuenow': '72', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuetext': '72%', 'aria-label': 'Storage' })
    expect(a.style).toContain('--meter-value:72%')
  })

  it('clamps the value it reports to the range', () => {
    const a = attrsOf(meter({ value: 140, min: 0, max: 120, 'aria-label': 'x' }), 'data-tobi="meter"')
    expect(a['aria-valuenow']).toBe('120')
    expect(a['aria-valuemax']).toBe('120')
  })

  it('is named by its label part, and shows the value without reading it twice', () => {
    const html = meter({ value: 30 }, h(MeterLabel, null, 'Battery'), h(MeterValue))
    const label = attrsOf(html, 'data-slot="meter-label"')
    expect(label.id).toBeTruthy()
    expect(attrsOf(html, 'data-tobi="meter"')['aria-labelledby']).toBe(label.id)
    expect(html).toMatch(/data-slot="meter-label"[^>]*>Battery</)
    expect(attrsOf(html, 'data-slot="meter-value"')['aria-hidden']).toBe('true')
    expect(html).toMatch(/data-slot="meter-value"[^>]*>30%</)
  })

  it('adds a track and an indicator as wide as the value after the label and value', () => {
    const html = meter({ value: 64, 'aria-label': 'x' }, h(MeterLabel, null, 'Disk'))
    expect(count(html, 'data-slot="meter-track"')).toBe(1)
    expect(attrsOf(html, 'data-slot="meter-indicator"').style).toContain('width:64%')
    expect(html.indexOf('data-slot="meter-label"')).toBeLessThan(html.indexOf('data-slot="meter-track"'))
  })

  it('does not add a second track when one is placed', () => {
    const html = meter({ value: 10, 'aria-label': 'x' }, h(MeterTrack, { id: 'mine' }, h(MeterIndicator)))
    expect(count(html, 'data-slot="meter-track"')).toBe(1)
    expect(attrsOf(html, 'data-slot="meter-track"').id).toBe('mine')
  })

  it('has no tone without thresholds, so it takes the accent colour', () => {
    expect(toneOf({})).toBeUndefined()
  })

  it('colours by thresholds as HTML meter does: the optimum range is good, one range away is a warning, two is danger', () => {
    // 높을수록 좋은 것 (배터리): optimum이 high보다 높다
    const battery = { low: 20, high: 60, optimum: 90 }
    expect(toneOf({ ...battery, value: 80 })).toBe('success')
    expect(toneOf({ ...battery, value: 40 })).toBe('warning')
    expect(toneOf({ ...battery, value: 10 })).toBe('danger')
    // 낮을수록 좋은 것 (디스크 사용량): optimum이 low보다 낮다
    const disk = { low: 60, high: 85, optimum: 0 }
    expect(toneOf({ ...disk, value: 30 })).toBe('success')
    expect(toneOf({ ...disk, value: 70 })).toBe('warning')
    expect(toneOf({ ...disk, value: 95 })).toBe('danger')
    // 가운데가 좋은 것: 양쪽 끝은 모두 경고일 뿐이다
    const middle = { low: 30, high: 70, optimum: 50 }
    expect(toneOf({ ...middle, value: 50 })).toBe('success')
    expect(toneOf({ ...middle, value: 10 })).toBe('warning')
    expect(toneOf({ ...middle, value: 90 })).toBe('warning')
  })

  it('treats a value on a boundary as inside the middle range, and clamps values past the ends', () => {
    expect(toneOf({ low: 20, high: 60, optimum: 90, value: 20 })).toBe('warning')
    expect(toneOf({ low: 20, high: 60, optimum: 90, value: 60 })).toBe('warning')
    expect(toneOf({ low: 20, high: 60, optimum: 90, value: 500 })).toBe('success')
    expect(toneOf({ low: 20, high: 60, optimum: 90, value: -5 })).toBe('danger')
  })

  it('keeps the threshold props off the element and passes the rest through', () => {
    const html = meter({ value: 5, low: 1, high: 9, optimum: 10, id: 'm', className: 'c', 'aria-label': 'x' })
    const a = attrsOf(html, 'data-tobi="meter"')
    expect(a).toMatchObject({ id: 'm', class: 'c' })
    expect(html).not.toMatch(/\slow=|\shigh=|\soptimum=/)
  })

  it('puts its stylesheet in the head once, with reduced motion, reduced transparency and forced colours rules', () => {
    const html = page(h(Meter, { value: 1, 'aria-label': 'a' }), h(Meter, { value: 2, 'aria-label': 'b' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-meter')).toHaveLength(1)
    expect(html.slice(html.indexOf('</head>'))).not.toContain('[data-tobi=meter]{')
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*meter-indicator\][^{]*\{transition:none/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{[^}]*meter-track/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*meter-indicator\]\{background:Highlight/)
    expect(head).toContain('--tobi-success')
  })
})
