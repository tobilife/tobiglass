// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { ColorPicker } from '../../src/react/color-picker'
import { attrsOf, body, count, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const AREA = 'aria-label="Saturation and brightness"'
const HUE = 'aria-label="Hue"'
const ALPHA = 'aria-label="Alpha"'
const INPUT = 'data-tobi="color-picker-input"'
const picker = (props: Record<string, unknown> = {}) => h(ColorPicker, { 'aria-label': 'Brand color', defaultValue: '#3b82f6', ...props })

describe('ColorPicker', () => {
  it('is a named group carrying its colour', () => {
    const html = body(picker())
    const root = attrsOf(html, 'data-tobi="color-picker"')
    expect(root.role).toBe('group')
    expect(root['aria-label']).toBe('Brand color')
    expect(root.style).toMatch(/--color-picker-color:/)
  })

  it('has an area whose thumb is one named slider for both channels, on a tab stop', () => {
    const html = body(picker())
    expect(attrsOf(html, 'data-slot="color-picker-area"').style).toMatch(/--color-area-background:\s*linear-gradient/)
    expect(attrsOf(html, AREA)).toMatchObject({ role: 'slider', tabindex: '0', 'aria-valuetext': 'Saturation 76%, Brightness 96%' })
  })

  it('has named hue and alpha sliders at the value, and no alpha without alpha', () => {
    const html = body(picker())
    const hue = attrsOf(html, HUE)
    expect(hue).toMatchObject({ role: 'slider', tabindex: '0', 'aria-valuemin': '0', 'aria-valuemax': '360', 'aria-valuetext': '217 degrees' })
    expect(hue['aria-valuenow']).toMatch(/^217(\.\d+)?$/)
    expect(attrsOf(html, ALPHA)).toMatchObject({ role: 'slider', 'aria-valuenow': '100', 'aria-valuetext': '100%' })
    expect(body(picker({ alpha: false }))).not.toContain(ALPHA)
  })

  it('shows the value in a named text field that takes any CSS colour', () => {
    const html = body(picker())
    expect(tagOf(html, INPUT)).toBe('input')
    expect(attrsOf(html, INPUT)).toMatchObject({ type: 'text', 'aria-label': 'Color value', value: '#3b82f6', autocomplete: 'off', spellcheck: 'false' })
    expect(attrsOf(body(picker({ inputLabel: 'Hex' })), INPUT)['aria-label']).toBe('Hex')
  })

  it('shows the colour as an image named in words, and has a named eye dropper button', () => {
    const html = body(picker())
    const swatch = attrsOf(html, 'data-slot="color-picker-swatch"')
    expect(swatch.role).toBe('img')
    expect(swatch['aria-label']).toMatch(/[a-z]/)
    expect(swatch.style).toMatch(/--color-picker-color:/)
    expect(tagOf(html, 'data-slot="color-picker-eye-dropper"')).toBe('button')
    expect(attrsOf(html, 'data-slot="color-picker-eye-dropper"')).toMatchObject({ type: 'button', 'aria-label': 'Pick from screen' })
    expect(html).toMatch(/color-picker-eye-dropper"[^>]*><svg[^>]*aria-hidden="true"/)
  })

  it('lists presets as named options only when given', () => {
    const html = body(picker({ swatches: ['#ef4444', '#22c55e'] }))
    expect(attrsOf(html, 'data-slot="color-picker-swatches"')).toMatchObject({ role: 'listbox', 'aria-label': 'Presets' })
    expect(attrsOf(html, 'aria-label="vivid red"')).toMatchObject({ role: 'option', 'aria-selected': 'false' })
    expect(count(html, 'role="option"')).toBe(2)
    expect(body(picker())).not.toContain('role="listbox"')
  })

  it('paints the area on a canvas only for spaces gradients cannot draw', () => {
    expect(body(picker())).not.toContain('<canvas')
    const html = body(picker({ space: 'oklch' }))
    expect(html).toContain('<canvas')
    expect(attrsOf(html, 'data-slot="color-picker-area-canvas"')['aria-hidden']).toBe('true')
  })

  it('submits the value under its name', () => {
    const html = body(picker({ name: 'brand' }))
    expect(attrsOf(html, 'name="brand"')).toMatchObject({ type: 'hidden', value: '#3b82f6' })
  })

  it('takes every part out of the tab order when disabled', () => {
    const html = body(picker({ disabled: true }))
    expect(attrsOf(html, 'data-tobi="color-picker"')).toHaveProperty('data-disabled')
    expect(attrsOf(html, AREA).tabindex).toBe('-1')
    expect(attrsOf(html, HUE).tabindex).toBe('-1')
    expect(attrsOf(html, INPUT)).toHaveProperty('disabled')
  })

  it('puts its stylesheet in the head once, with 44pt targets, reduced motion, transparency and forced colours rules', () => {
    const html = page(picker(), picker({ 'aria-label': 'Second' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-color-picker')).toHaveLength(1)
    // 28px 손잡이의 안쪽 22px에서 사방 11px = 44pt, 28px 막대에서 위아래 8px = 44pt
    expect(head).toMatch(/\[data-tobi=color-picker\] \.knob\{box-sizing:border-box;width:28px;height:28px;border:3px/)
    expect(head).toMatch(/\[data-tobi=color-picker\] \.knob::before\{[^}]*inset:-11px/)
    expect(head).toMatch(/\[data-tobi=color-picker\] \.track::before\{[^}]*inset:-8px 0/)
    expect(head).toMatch(/\.dropper\{[^}]*width:44px;height:44px/)
    expect(head).toMatch(/\.dropper\[data-unsupported\]\{display:none\}/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{\[data-tobi=color-picker-input\]\{transition:none/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{[^}]*\[data-tobi=color-picker-input\]\{background:Canvas/)
    expect(head).toMatch(/forced-colors:active\)\{\[data-tobi=color-picker\] :is\(\.area,\.track,\.swatch,\.knob\)[^{]*\{forced-color-adjust:none/)
  })
})
