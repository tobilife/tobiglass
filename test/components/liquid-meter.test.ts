// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { LiquidMeter, type LiquidMeterProps } from '../../src/react/liquid-meter'
import { attrsOf, body, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const meter = (props: Partial<LiquidMeterProps> = {}) => h(LiquidMeter, { label: 'Tank', value: 64, className: 'm', ...props })

describe('LiquidMeter', () => {
  it('is a meter named by its label, with its value', () => {
    const html = body(meter())
    const a = attrsOf(html, 'class="m"')
    expect(a.role).toBe('meter')
    expect(a['aria-valuenow']).toBe('64')
    expect(a['aria-valuemin']).toBe('0')
    expect(a['aria-valuemax']).toBe('100')
    const label = attrsOf(html, 'data-slot="meter-label"')
    expect(a['aria-labelledby']).toContain(label.id)
    expect(html).toMatch(/data-slot="meter-label"[^>]*>Tank</)
    expect(html).toMatch(/data-slot="meter-value"[^>]*>64%</)
  })

  it('fills the vessel to the value, drawn out of the accessibility tree', () => {
    const html = body(meter({ value: 30, min: 0, max: 60 }))
    const vessel = attrsOf(html, 'data-slot="liquid-vessel"')
    expect(vessel['aria-hidden']).toBe('true')
    expect(vessel.style).toContain('--liquid-level:0.5')
  })

  it('clamps the fill to the range', () => {
    expect(attrsOf(body(meter({ value: 140 })), 'data-slot="liquid-vessel"').style).toMatch(/--liquid-level:1(;|$)/)
    expect(attrsOf(body(meter({ value: -5 })), 'data-slot="liquid-vessel"').style).toMatch(/--liquid-level:0(;|$)/)
  })

  it('takes a tone from low, high and optimum like <meter>', () => {
    expect(attrsOf(body(meter({ value: 10, low: 25, high: 75, optimum: 60 })), 'class="m"')['data-tone']).toBe('warning')
    expect(attrsOf(body(meter({ value: 50, low: 25, high: 75, optimum: 60 })), 'class="m"')['data-tone']).toBe('success')
    expect(attrsOf(body(meter({ value: 90, low: 25, high: 75, optimum: 10 })), 'class="m"')['data-tone']).toBe('danger')
    expect(attrsOf(body(meter()), 'class="m"')).not.toHaveProperty('data-tone')
  })

  it('draws a tank or a round porthole', () => {
    expect(attrsOf(body(meter()), 'class="m"')['data-shape']).toBe('tank')
    expect(attrsOf(body(meter({ shape: 'round' })), 'class="m"')['data-shape']).toBe('round')
  })

  it('formats the value it shows', () => {
    expect(body(meter({ value: 1200, max: 2000, format: { style: 'unit', unit: 'liter' } }))).toMatch(/data-slot="meter-value"[^>]*>1,200 L</)
  })

  it('ships styles for reduced motion, reduced transparency and forced colours', () => {
    const html = page(meter())
    const css = html.match(/<style[^>]*href="(?:[^"]* )?tobiglass-liquid-meter(?: [^"]*)?"[^>]*>([\s\S]*?)<\/style>/)?.[1] ?? ''
    expect(css).toContain('@media (prefers-reduced-motion:reduce)')
    expect(css).toContain('@media (prefers-reduced-transparency:reduce)')
    expect(css).toContain('@media (forced-colors:active)')
  })
})
