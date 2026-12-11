// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { ProgressRing } from '../../src/react/progress-ring'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const ring = (props: Record<string, unknown>): string => body(h(ProgressRing, props as never))
const root = (props: Record<string, unknown>): Record<string, string> => attrsOf(ring({ 'aria-label': 'x', ...props }), 'data-tobi="progress-ring"')

describe('ProgressRing', () => {
  it('is a named progress bar with its range and a read-out value', () => {
    expect(root({ value: 40, 'aria-label': 'Uploading' })).toMatchObject({ role: 'progressbar', 'aria-label': 'Uploading', 'aria-valuenow': '40', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuetext': '40%' })
  })

  it('is indeterminate without a value: no aria-valuenow, and the arc length is left to the stylesheet', () => {
    const html = ring({ value: null, 'aria-label': 'Preparing' })
    const a = attrsOf(html, 'data-tobi="progress-ring"')
    expect(a).not.toHaveProperty('aria-valuenow')
    expect(a).toHaveProperty('data-indeterminate')
    expect(attrsOf(html, 'data-tobi="progress-ring-arc"')).not.toHaveProperty('style')
  })

  it('marks progress and completion', () => {
    expect(root({ value: 40 })).toHaveProperty('data-progressing')
    expect(root({ value: 100 })).toHaveProperty('data-complete')
  })

  it('draws a hidden ring whose arc is as long as the value', () => {
    const html = ring({ value: 64, 'aria-label': 'x' })
    expect(attrsOf(html, 'viewBox="0 0 100 100"')['aria-hidden']).toBe('true')
    expect(count(html, '<path')).toBe(2)
    const arc = attrsOf(html, 'data-tobi="progress-ring-arc"')
    expect(arc.d).toBe(attrsOf(html, 'data-tobi="progress-ring-track"').d)
    expect(arc.pathLength).toBe('100')
    expect(arc.style).toContain('stroke-dasharray:64 100')
    expect(attrsOf(ring({ value: 3, max: 4, 'aria-label': 'x' }), 'data-tobi="progress-ring-arc"').style).toContain('stroke-dasharray:75 100')
    expect(attrsOf(ring({ value: 0, 'aria-label': 'x' }), 'data-tobi="progress-ring-arc"').style).toContain('opacity:0')
  })

  it('writes nothing in the centre unless asked; showValue writes the value, hidden from screen readers', () => {
    expect(ring({ value: 40, 'aria-label': 'x' })).not.toContain('data-slot="progress-value"')
    const html = ring({ value: 40, 'aria-label': 'x', showValue: true })
    expect(attrsOf(html, 'data-slot="progress-value"')['aria-hidden']).toBe('true')
    expect(html).toMatch(/data-tobi="progress-ring-dial"[^>]*><svg[\s\S]*<\/svg><span[^>]*data-slot="progress-value"[^>]*>40%</)
    expect(body(h(ProgressRing, { value: 2, max: 5, 'aria-label': 'x' }, '2/5'))).toMatch(/data-slot="progress-value"[^>]*>2\/5</)
  })

  it('is named by a visible label under the ring', () => {
    const html = ring({ value: 75, label: 'Exporting' })
    const label = attrsOf(html, 'data-slot="progress-label"')
    expect(attrsOf(html, 'data-tobi="progress-ring"')['aria-labelledby']).toBe(label.id)
    expect(html).toMatch(/data-slot="progress-label"[^>]*>Exporting</)
    expect(html.indexOf('data-tobi="progress-ring-dial"')).toBeLessThan(html.indexOf('data-slot="progress-label"'))
  })

  it('takes its size and keeps a given style; its own props stay off the element', () => {
    const a = root({ value: 1, size: 64, style: { margin: '4px' } })
    expect(a.style).toContain('--progress-ring-size:64px')
    expect(a.style).toContain('margin:4px')
    expect(ring({ value: 1, size: 64, showValue: true, 'aria-label': 'x' })).not.toMatch(/\ssize=|\sshowvalue=|\sshowValue=/)
  })

  it('puts its stylesheet in the head once: it spins, and under reduced motion stays a faded ring', () => {
    const html = page(h(ProgressRing, { value: null, 'aria-label': 'a' }), h(ProgressRing, { value: 5, 'aria-label': 'b' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-progress-ring')).toHaveLength(1)
    expect(head).toContain('@keyframes tobi-ring')
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^@]*\[data-indeterminate\] svg\{animation:none\}[^@]*stroke-dasharray:none;opacity:\.45/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{[^}]*progress-ring-track/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*progress-ring-arc\][^{]*\{stroke:Highlight/)
  })
})
