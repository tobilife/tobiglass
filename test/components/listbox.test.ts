// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Listbox, ListboxGroup, ListboxGroupLabel, ListboxItem, ListboxSeparator } from '../../src/react/listbox'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const option = (value: string, extra: Record<string, unknown> = {}) => h(ListboxItem, { key: value, value, ...extra } as never, value[0]!.toUpperCase() + value.slice(1))

const fruit = (props: Record<string, unknown> = {}) =>
  h(Listbox, { 'aria-label': 'Fruit', ...props } as never, option('apple'), option('banana'), option('cherry', { disabled: true }), option('date'))

/** role="option"인 여는 태그들 */
const options = (html: string): string[] => html.match(/<[a-z]+[^>]*role="option"[^>]*>/g) ?? []
const attr = (tag: string, name: string): string | undefined => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]

describe('Listbox', () => {
  it('is a named listbox of options in a well', () => {
    const html = body(fruit())
    const root = attrsOf(html, 'data-tobi="listbox"')
    expect(root.role).toBe('listbox')
    expect(root['aria-label']).toBe('Fruit')
    expect(root).not.toHaveProperty('aria-multiselectable')
    expect(root).not.toHaveProperty('data-glass')
    expect(options(html)).toHaveLength(4)
    expect(html).toMatch(/data-tobi="listbox-text"[^>]*>Banana<\/span>/)
  })

  it('marks the selected option and checks it, and only it', () => {
    const html = body(fruit({ defaultValue: 'banana' }))
    expect(options(html).map((t) => attr(t, 'aria-selected'))).toEqual(['false', 'true', 'false', 'false'])
    expect(count(html, 'data-tobi="listbox-check"')).toBe(1)
    expect(html).toMatch(/>Banana<\/span><span[^>]*data-tobi="listbox-check"|>Banana<\/span><span[^>]*data-slot="listbox-item-indicator"/)
    expect(attrsOf(html, 'data-tobi="listbox-check"')['aria-hidden']).toBe('true')
  })

  it('keeps one tab stop, on the selected option', () => {
    const tags = options(body(fruit({ defaultValue: 'banana' })))
    expect(tags.map((t) => attr(t, 'tabindex'))).toEqual(['-1', '0', '-1', '-1'])
  })

  it('marks a disabled option', () => {
    const cherry = options(body(fruit()))[2]!
    expect(attr(cherry, 'aria-disabled')).toBe('true')
    expect(cherry).toContain('data-disabled=""')
  })

  it('submits its value under its name', () => {
    const html = body(fruit({ name: 'fruit', defaultValue: 'date' }))
    expect(html).toMatch(/<textarea[^>]*name="fruit"[^>]*>date<\/textarea>|<textarea[^>]*name="fruit"[^>]*>\s*date/)
  })

  it('selects several, each sent under the name', () => {
    const html = body(fruit({ multiple: true, name: 'fruit', defaultValue: ['apple', 'date'] }))
    expect(attrsOf(html, 'data-tobi="listbox"')['aria-multiselectable']).toBe('true')
    expect(options(html).map((t) => attr(t, 'aria-selected'))).toEqual(['true', 'false', 'false', 'true'])
    expect(count(html, 'data-tobi="listbox-check"')).toBe(2)
    const sent = (html.match(/<input[^>]*name="fruit"[^>]*>/g) ?? []).map((t) => attr(t, 'value'))
    expect(sent).toEqual(['apple', 'date'])
  })

  it('names groups by their label and hides separators', () => {
    const html = body(
      h(Listbox, { 'aria-label': 'Toppings' } as never, h(ListboxGroup, null, h(ListboxGroupLabel, null, 'Classic'), option('cheese')), h(ListboxSeparator), option('olives')),
    )
    expect(attrsOf(html, 'role="group"')).toBeTruthy()
    expect(attrsOf(html, 'data-slot="listbox-separator"')['aria-hidden']).toBe('true')
    expect(options(html)).toHaveLength(2)
  })

  it('marks the glass panel', () => {
    expect(attrsOf(body(fruit({ glass: true })), 'data-tobi="listbox"')).toHaveProperty('data-glass')
  })

  it('puts its stylesheet in the head once: 44 point rows, reduced transparency, forced colours', () => {
    const html = page(fruit(), fruit({ 'aria-label': 'Other' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-listbox')).toHaveLength(1)
    expect(head).toMatch(/\[data-tobi=listbox\] \[role=option\]\{[^}]*min-height:44px/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=listbox\]\{background:Canvas\}/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{\[data-tobi=listbox\] \[role=option\]\{transition:none/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*\[data-selected\]\{background:Highlight/)
    // 가상 초점(콤보박스 안)은 강조 바탕이 사라지는 강제 색상에서 윤곽선으로 보인다
    expect(head).toMatch(/forced-colors:active\)\{[^@]*\[data-highlighted\]\{outline:2px solid Highlight/)
    expect(head).toMatch(/\[data-tobi=listbox\]\[data-orientation=horizontal\]\{flex-direction:row/)
  })
})
