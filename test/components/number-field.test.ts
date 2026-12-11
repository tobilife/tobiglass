// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Field, FieldLabel } from '../../src/react/field'
import { NumberField } from '../../src/react/number-field'
import { attrsOf, body, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const INPUT = 'data-tobi="number-field-input"'
const DEC = 'data-tobi="number-field-decrement"'
const INC = 'data-tobi="number-field-increment"'

describe('NumberField', () => {
  it('is a text input named by its aria-label, with a number keyboard and no autocomplete', () => {
    const html = body(h(NumberField, { 'aria-label': 'Guests', defaultValue: 3 }))
    expect(tagOf(html, INPUT)).toBe('input')
    expect(attrsOf(html, INPUT)).toMatchObject({ type: 'text', 'aria-label': 'Guests', inputmode: 'numeric', autocomplete: 'off', value: '3' })
    // 이름은 칸에 붙는다: 감싸는 뿌리에는 없다
    expect(attrsOf(html, 'data-tobi="number-field"')).not.toHaveProperty('aria-label')
  })

  it('has named decrease and increase buttons around the input that control it and stay out of the tab order', () => {
    const html = body(h(NumberField, { 'aria-label': 'Guests', defaultValue: 3 }))
    const id = attrsOf(html, INPUT).id
    expect(id).toBeTruthy()
    for (const [marker, name] of [
      [DEC, 'Decrease'],
      [INC, 'Increase'],
    ] as const) {
      expect(tagOf(html, marker)).toBe('button')
      expect(attrsOf(html, marker)).toMatchObject({ type: 'button', 'aria-label': name, tabindex: '-1', 'aria-controls': id })
    }
    expect(html.indexOf(DEC)).toBeLessThan(html.indexOf(INPUT))
    expect(html.indexOf(INPUT)).toBeLessThan(html.indexOf(INC))
    expect(html).toMatch(/number-field-decrement"[^>]*><svg[^>]*aria-hidden="true"/)
  })

  it('takes its own button names', () => {
    const html = body(h(NumberField, { 'aria-label': 'Guests', incrementLabel: 'More guests', decrementLabel: 'Fewer guests' }))
    expect(attrsOf(html, INC)['aria-label']).toBe('More guests')
    expect(attrsOf(html, DEC)['aria-label']).toBe('Fewer guests')
  })

  it('disables the button that would step past a bound', () => {
    const html = body(h(NumberField, { 'aria-label': 'Guests', min: 0, max: 5, defaultValue: 5 }))
    expect(attrsOf(html, INC)).toHaveProperty('disabled')
    expect(attrsOf(html, INC)['aria-disabled']).toBe('true')
    expect(attrsOf(html, DEC)).not.toHaveProperty('disabled')
  })

  it('shows the number formatted but submits it as is, under its name', () => {
    const html = body(h(NumberField, { 'aria-label': 'Amount', name: 'amount', defaultValue: 1234 }))
    expect(attrsOf(html, INPUT).value).toBe('1,234')
    expect(attrsOf(html, 'type="hidden"')).toMatchObject({ name: 'amount', value: '1234' })
    // 보이는 칸 자체는 폼에 가지 않는다
    expect(attrsOf(html, INPUT)).not.toHaveProperty('name')
  })

  it('takes its label and its form name from a Field', () => {
    const html = body(h(Field, { name: 'qty' }, h(FieldLabel, null, 'Quantity'), h(NumberField, { defaultValue: 2 })))
    const target = attrsOf(html, 'data-slot="field-label"').for
    expect(target).toBeTruthy()
    expect(attrsOf(html, 'type="text"').id).toBe(target)
    expect(attrsOf(html, 'type="hidden"').name).toBe('qty')
  })

  it('marks a disabled field on the root and disables the input', () => {
    const html = body(h(NumberField, { 'aria-label': 'Guests', disabled: true }))
    expect(attrsOf(html, 'data-tobi="number-field"')).toHaveProperty('data-disabled')
    expect(attrsOf(html, INPUT)).toHaveProperty('disabled')
  })

  it('puts its stylesheet in the head once, with 44px buttons, reduced motion, transparency and forced colours rules', () => {
    const html = page(h(NumberField, { 'aria-label': 'a' }), h(NumberField, { 'aria-label': 'b' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-number-field')).toHaveLength(1)
    expect(head).toMatch(/\[data-tobi=number-field\] button\{[^}]*width:44px;min-height:44px/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*\[data-tobi=number-field\][^{]*\{transition:none/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=number-field\]/)
    expect(head).toMatch(/forced-colors:active\)\{\[data-tobi=number-field\]\{border-color:CanvasText/)
  })
})
