// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { MultiSelect, MultiSelectContent, MultiSelectEmpty, MultiSelectInput, MultiSelectItem, MultiSelectLabel, MultiSelectList, type MultiSelectInputProps, type MultiSelectProps } from '../../src/react/multi-select'
import { attrsOf, body, count, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const select = (props: Partial<MultiSelectProps> = {}, input: MultiSelectInputProps = {}) =>
  h(
    MultiSelect,
    { name: 'toppings', defaultValue: ['cheese', 'olives'], ...props },
    h(MultiSelectLabel, null, 'Toppings'),
    h(MultiSelectInput, { placeholder: 'Add toppings', ...input }),
    h(MultiSelectContent, null, h(MultiSelectList, null, h(MultiSelectItem, { value: 'cheese' }, 'Cheese'), h(MultiSelectItem, { value: 'ham' }, 'Ham'), h(MultiSelectItem, { value: 'olives' }, 'Olives')), h(MultiSelectEmpty, null, 'No topping found')),
  )

/** 여는 태그들 중 `marker`가 든 것마다의 속성 */
const allAttrs = (html: string, marker: string): Record<string, string>[] =>
  [...html.matchAll(/<[a-z]+[^>]*>/g)].map((m) => m[0]).filter((tag) => tag.includes(marker)).map((tag) => attrsOf(tag, marker))

describe('MultiSelect', () => {
  it('draws the chosen values as removable chips, then the input, inside one toolbar well', () => {
    const html = body(select())
    expect(tagOf(html, 'data-tobi="multi-select"')).toBe('div')
    expect(attrsOf(html, 'data-tobi="multi-select"').role).toBe('toolbar')
    const chips = allAttrs(html, 'data-tobi="multi-select-chip"')
    expect(chips.map((c) => c['aria-label'])).toEqual(['Cheese', 'Olives'])
    for (const chip of chips) {
      expect(chip.role).toBe('group')
      // 알약은 탭 자리를 차지하지 않는다: 칸에서 화살표로 간다
      expect(chip.tabindex).toBe('-1')
    }
    const removes = allAttrs(html, 'data-tobi="multi-select-remove"')
    expect(removes.map((r) => r['aria-label'])).toEqual(['Remove Cheese', 'Remove Olives'])
    expect(removes.every((r) => r.type === 'button')).toBe(true)
    // 알약, 칸 순서로 우물 안에
    expect(html.indexOf('data-tobi="multi-select"')).toBeLessThan(html.indexOf('data-tobi="multi-select-chip"'))
    expect(html.lastIndexOf('data-tobi="multi-select-chip"')).toBeLessThan(html.indexOf('data-tobi="multi-select-input"'))
  })

  it('keeps a text input with the combobox role for filtering, closed at first', () => {
    const html = body(select())
    expect(tagOf(html, 'data-tobi="multi-select-input"')).toBe('input')
    const a = attrsOf(html, 'data-tobi="multi-select-input"')
    expect(a).toMatchObject({ role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false', placeholder: 'Add toppings' })
    // 친 글은 값이 아니다: 폼에는 숨은 칸들이 간다
    expect(a.name).toBeUndefined()
    expect(html).not.toContain('role="listbox"')
  })

  it('submits one hidden value per chosen item under the name', () => {
    const html = body(select())
    const values = [...html.matchAll(/<input[^>]*>/g)].map((m) => attrsOf(m[0], '<input')).filter((a) => a.name === 'toppings')
    expect(values.map((a) => a.value)).toEqual(['cheese', 'olives'])
    expect(values.every((a) => a.type === 'hidden')).toBe(true)
  })

  it('labels the input with a native label and names the remove buttons with removeLabel', () => {
    const html = body(select({}, { removeLabel: (label) => `Drop ${label}` }))
    expect(tagOf(html, 'data-tobi="multi-select-label"')).toBe('label')
    expect(attrsOf(html, 'data-tobi="multi-select-label"').for).toBe(attrsOf(html, 'data-tobi="multi-select-input"').id)
    expect(allAttrs(html, 'data-tobi="multi-select-remove"').map((r) => r['aria-label'])).toEqual(['Drop Cheese', 'Drop Olives'])
  })

  it('puts className and style on the well and draws no chips without a value', () => {
    const html = body(select({ defaultValue: [] }, { className: 'c', style: { width: 300 } }))
    expect(attrsOf(html, 'data-tobi="multi-select"')).toMatchObject({ class: 'c', style: 'width:300px' })
    expect(html).not.toContain('data-tobi="multi-select-chip"')
    expect(attrsOf(html, 'data-tobi="multi-select-input"').class).toBeUndefined()
  })

  it('puts its stylesheet in the head once, with a glass list, 44 point targets, and the motion, transparency and forced-colour fallbacks', () => {
    const html = page(select(), select({ name: 'b' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-multi-select')).toHaveLength(1)
    expect(count(head, '[data-tobi=multi-select]{box-sizing:border-box')).toBe(1)
    expect(head).toMatch(/\[data-tobi=multi-select\]:focus-within\{border-color:var\(--tobi-accent\)/)
    expect(head).toMatch(/\[data-tobi=multi-select-remove\]::before\{[^}]*inset:-8px/)
    expect(head).toMatch(/\[data-tobi=multi-select-chip\]:focus-visible\{outline:2px solid/)
    expect(head).toMatch(/\[data-tobi=multi-select-list\]\{[^}]*--glass-blur/)
    expect(head).toMatch(/\[data-tobi=multi-select-list\] \[role=option\]\{min-height:44px/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{\[data-tobi=multi-select\],\[data-tobi=multi-select-chip\]\{transition:none\}\[data-tobi=multi-select-list\]\{transition:opacity/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=multi-select\]\{background:Canvas/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*\[data-tobi=multi-select-chip\]\{border:1px solid CanvasText/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*\[data-tobi=multi-select-list\]\{border:1px solid CanvasText/)
  })
})
