// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { ColorSwatch, ColorSwatches } from '../../src/react/color-swatches'
import { attrsOf, body, count, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const swatches = (props: Record<string, unknown> = {}) =>
  h(
    ColorSwatches,
    { 'aria-label': 'Accent colour', defaultValue: 'green', ...props },
    h(ColorSwatch, { value: 'red', color: '#ef4444', label: 'Red' }),
    h(ColorSwatch, { value: 'green', color: '#22c55e', label: 'Green' }),
    h(ColorSwatch, { value: '#3b82f6', label: 'Blue' }),
  )

/** role="radio"인 여는 태그들 */
const radios = (html: string): string[] => html.match(/<[a-z]+[^>]*role="radio"[^>]*>/g) ?? []

describe('ColorSwatches', () => {
  it('is a named radio group of swatch buttons, each named by its colour', () => {
    const html = body(swatches())
    const root = attrsOf(html, 'data-tobi="color-swatches"')
    expect(root.role).toBe('radiogroup')
    expect(root['aria-label']).toBe('Accent colour')
    expect(radios(html)).toHaveLength(3)
    for (const name of ['Red', 'Green', 'Blue']) {
      const radio = attrsOf(html, `aria-label="${name}"`)
      expect(radio).toMatchObject({ role: 'radio', type: 'button', 'data-tobi': 'color-swatch', title: name })
    }
    expect(tagOf(html, 'aria-label="Red"')).toBe('button')
  })

  it('checks the swatch of the value, with one tab stop on it', () => {
    const html = body(swatches())
    expect(attrsOf(html, 'aria-label="Green"')).toMatchObject({ 'aria-checked': 'true', tabindex: '0' })
    expect(attrsOf(html, 'aria-label="Green"')).toHaveProperty('data-checked')
    expect(attrsOf(html, 'aria-label="Red"')).toMatchObject({ 'aria-checked': 'false', tabindex: '-1' })
    expect(attrsOf(html, 'aria-label="Red"')).not.toHaveProperty('data-checked')
    expect(count(html, 'aria-checked="true"')).toBe(1)
  })

  it('paints each chip with its colour, or its value without one, and hides the check mark from screen readers', () => {
    const html = body(swatches())
    const chips = html.match(/<span class="chip" style="[^"]*"/g) ?? []
    expect(chips).toHaveLength(3)
    expect(chips[0]).toContain('--_c:#ef4444')
    expect(chips[2]).toContain('--_c:#3b82f6')
    expect(count(html, '<svg viewBox="0 0 24 24" aria-hidden="true">')).toBe(3)
  })

  it('submits the checked value through hidden native radios under its name', () => {
    const html = body(swatches({ name: 'accent' }))
    expect(count(html, 'type="radio"')).toBe(3)
    expect(count(html, 'name="accent"')).toBe(3)
    expect(html).toMatch(/<input[^>]*value="green"[^>]*checked=""|<input[^>]*checked=""[^>]*value="green"/)
  })

  it('disables every swatch with the group', () => {
    const html = body(swatches({ disabled: true }))
    expect(attrsOf(html, 'data-tobi="color-swatches"')['aria-disabled']).toBe('true')
    for (const radio of radios(html)) expect(radio).toContain('data-disabled=""')
  })

  it('puts its stylesheet in the head once, with 44px swatches, reduced motion and forced colours rules', () => {
    const html = page(swatches(), swatches({ 'aria-label': 'Second' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-color-swatches')).toHaveLength(1)
    expect(head).toMatch(/\[data-tobi=color-swatch\]\{[^}]*width:44px;height:44px/)
    expect(head).toMatch(/\[data-tobi=color-swatch\]\[data-checked\]>svg\{opacity:1\}/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*\[data-tobi=color-swatch\]>svg\{transition:none/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*forced-color-adjust:none[^@]*\[data-tobi=color-swatch\]\[data-checked\]\{outline:2px solid Highlight/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*path\+path\{stroke:CanvasText\}/)
  })
})
