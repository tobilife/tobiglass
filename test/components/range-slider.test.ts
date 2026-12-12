// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { RangeSlider } from '../../src/react/range-slider'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const MIN = 'aria-label="Minimum"'
const MAX = 'aria-label="Maximum"'
const price = (props: Record<string, unknown> = {}) => h(RangeSlider, { 'aria-label': 'Price', min: 0, max: 500, step: 10, defaultValue: [100, 400], minStepsBetweenThumbs: 5, ...props })

describe('RangeSlider', () => {
  it('is a named group of two named range inputs, one per thumb', () => {
    const html = body(price())
    const root = attrsOf(html, 'data-tobi="range-slider"')
    expect(root.role).toBe('group')
    expect(root['aria-label']).toBe('Price')
    expect(count(html, 'type="range"')).toBe(2)
    expect(attrsOf(html, MIN)).toMatchObject({ type: 'range', value: '100', step: '10' })
    expect(attrsOf(html, MAX)).toMatchObject({ type: 'range', value: '400', step: '10' })
    expect(count(html, 'data-slot="slider-thumb"')).toBe(2)
    expect(html.indexOf(MIN)).toBeLessThan(html.indexOf(MAX))
  })

  it('keeps each thumb between the ends and the other thumb, the minimum distance apart', () => {
    const html = body(price())
    // 5걸음(50) 간격: 최솟값 손잡이는 350까지, 최댓값 손잡이는 150부터
    expect(attrsOf(html, MIN)).toMatchObject({ min: '0', max: '350' })
    expect(attrsOf(html, MAX)).toMatchObject({ min: '150', max: '500' })
  })

  it('takes its own thumb names', () => {
    const html = body(price({ thumbLabels: ['Lowest price', 'Highest price'] }))
    expect(attrsOf(html, 'aria-label="Lowest price"').type).toBe('range')
    expect(attrsOf(html, 'aria-label="Highest price"').type).toBe('range')
    expect(html).not.toContain(MIN)
  })

  it('starts at the whole range without a value', () => {
    const html = body(h(RangeSlider, { 'aria-label': 'Volume' }))
    expect(attrsOf(html, MIN).value).toBe('0')
    expect(attrsOf(html, MAX).value).toBe('100')
  })

  it('submits both values under its name, and each under its own with names', () => {
    const one = body(price({ name: 'price' }))
    expect(attrsOf(one, 'name="price"')).toMatchObject({ type: 'hidden', value: '100/400' })
    const two = body(price({ names: ['min_price', 'max_price'] }))
    expect(attrsOf(two, 'name="min_price"')).toMatchObject({ type: 'hidden', value: '100' })
    expect(attrsOf(two, 'name="max_price"')).toMatchObject({ type: 'hidden', value: '400' })
    expect(one).not.toContain('min_price')
  })

  it('disables both thumbs and their form values when disabled', () => {
    const html = body(price({ disabled: true, names: ['lo', 'hi'] }))
    expect(attrsOf(html, 'data-tobi="range-slider"')).toHaveProperty('data-disabled')
    expect(attrsOf(html, MIN)).toHaveProperty('disabled')
    expect(attrsOf(html, MAX)).toHaveProperty('disabled')
    expect(attrsOf(html, 'name="lo"')).toHaveProperty('disabled')
  })

  it('puts its stylesheet in the head once, with 44pt thumbs, reduced motion, transparency and forced colours rules', () => {
    const html = page(price(), price({ 'aria-label': 'Second' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-range-slider')).toHaveLength(1)
    // 28px 손잡이 + 사방 8px = 44pt
    expect(head).toMatch(/\[data-tobi=range-slider\] \.thumb\{[^}]*width:28px;height:28px/)
    expect(head).toMatch(/\[data-tobi=range-slider\] \.thumb::before\{[^}]*inset:-8px/)
    expect(head).toMatch(/\[data-tobi=range-slider\] \.thumb:has\(:focus-visible\)\{outline:2px solid/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{\[data-tobi=range-slider\] \.thumb\{transition:none/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=range-slider\] \.rail\{background:/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*\.fill\{background:Highlight\}[^@]*\.thumb\{forced-color-adjust:none;background:CanvasText/)
  })
})
