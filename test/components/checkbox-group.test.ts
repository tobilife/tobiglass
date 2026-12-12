// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { CheckboxGroup, CheckboxGroupItem } from '../../src/react/checkbox-group'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const item = (value: string, extra: Record<string, unknown> = {}) => h(CheckboxGroupItem, { key: value, value, ...extra } as never, value[0]!.toUpperCase() + value.slice(1))

const toppings = (props: Record<string, unknown> = {}) =>
  h(CheckboxGroup, { label: 'Toppings', name: 'toppings', ...props } as never, item('cheese'), item('ham', { description: 'Smoked, from the farm shop' }), item('olives'))

/** 줄(role="checkbox")의 여는 태그들, 문서 순서대로 */
const rows = (html: string): string[] => html.match(/<button[^>]*data-tobi="checkbox-group-item"[^>]*>/g) ?? []
const attr = (tag: string, name: string): string | undefined => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]
/** id가 가리키는 요소의 글 */
const textOf = (html: string, id: string): string | undefined => html.match(new RegExp(`id="${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>([^<]*)<`))?.[1]

describe('CheckboxGroup', () => {
  it('is a group named by its visible label and described by its description', () => {
    const html = body(toppings({ description: 'Pick as many as you like.' }))
    const group = attrsOf(html, 'data-tobi="checkbox-group"')
    expect(group.role).toBe('group')
    expect(textOf(html, group['aria-labelledby']!)).toBe('Toppings')
    expect(textOf(html, group['aria-describedby']!)).toBe('Pick as many as you like.')
  })

  it('takes aria-label instead when there is no visible label', () => {
    const group = attrsOf(body(toppings({ label: undefined, 'aria-label': 'Toppings' })), 'data-tobi="checkbox-group"')
    expect(group['aria-label']).toBe('Toppings')
    expect(group).not.toHaveProperty('aria-labelledby')
  })

  it('renders each row as a checkbox button named by its title, with its description linked', () => {
    const html = body(toppings({ defaultValue: ['ham'] }))
    const tags = rows(html)
    expect(tags).toHaveLength(3)
    for (const tag of tags) {
      expect(attr(tag, 'role')).toBe('checkbox')
      expect(attr(tag, 'type')).toBe('button')
    }
    expect(tags.map((t) => attr(t, 'aria-checked'))).toEqual(['false', 'true', 'false'])
    expect(tags.map((t) => textOf(html, attr(t, 'aria-labelledby')!))).toEqual(['Cheese', 'Ham', 'Olives'])
    expect(textOf(html, attr(tags[1]!, 'aria-describedby')!)).toBe('Smoked, from the farm shop')
    expect(attr(tags[0]!, 'aria-describedby')).toBeUndefined()
    // 표시는 꾸밈이다
    expect(count(html, '<svg viewBox="0 0 24 24" aria-hidden="true">')).toBe(3)
  })

  it('submits every checked row under the group name', () => {
    const html = body(toppings({ defaultValue: ['cheese', 'olives'] }))
    const inputs = html.match(/<input[^>]*name="toppings"[^>]*>/g) ?? []
    expect(inputs.map((t) => attr(t, 'value'))).toEqual(['cheese', 'ham', 'olives'])
    expect(inputs.map((t) => /\schecked=""/.test(t))).toEqual([true, false, true])
    for (const input of inputs) expect(attr(input, 'aria-hidden')).toBe('true')
  })

  it('shows "select all" as mixed, checked or unchecked from the rows, already on the server', () => {
    const parent = (value: string[]) => {
      const html = body(toppings({ selectAll: 'All toppings', defaultValue: value }))
      const first = rows(html)[0]!
      expect(textOf(html, attr(first, 'aria-labelledby')!)).toBe('All toppings')
      return attr(first, 'aria-checked')
    }
    expect(parent(['ham'])).toBe('mixed')
    expect(parent(['cheese', 'ham', 'olives'])).toBe('true')
    expect(parent([])).toBe('false')
  })

  it('leaves "select all" out of the form and marks the group so its rows indent', () => {
    const html = body(toppings({ selectAll: 'All toppings', defaultValue: ['ham'] }))
    expect(rows(html)).toHaveLength(4)
    expect(attrsOf(html, 'data-tobi="checkbox-group"')).toHaveProperty('data-select-all')
    expect((html.match(/<input[^>]*name="toppings"[^>]*>/g) ?? []).map((t) => attr(t, 'value'))).toEqual(['cheese', 'ham', 'olives'])
    expect(attrsOf(body(toppings()), 'data-tobi="checkbox-group"')).not.toHaveProperty('data-select-all')
  })

  it('disables one row, or the whole group', () => {
    const one = rows(body(h(CheckboxGroup, { 'aria-label': 'Alerts' } as never, item('email'), item('sms', { disabled: true }))))
    expect(one[0]).not.toContain('data-disabled')
    expect(one[1]).toContain('data-disabled=""')
    const all = body(toppings({ disabled: true }))
    expect(attrsOf(all, 'data-tobi="checkbox-group"')['aria-disabled']).toBe('true')
    for (const row of rows(all)) expect(row).toContain('data-disabled=""')
  })

  it('carries required to the form with a hidden native checkbox', () => {
    const html = body(toppings({ required: true }))
    expect(attrsOf(html, 'data-tobi="checkbox-group"')).toHaveProperty('data-required')
    expect(html).toMatch(/<input[^>]*type="checkbox"[^>]*required=""|<input[^>]*required=""[^>]*type="checkbox"/)
  })

  it('puts its stylesheet in the head once: 44 point rows, reduced motion, reduced transparency, forced colours', () => {
    const html = page(toppings(), toppings({ label: 'Other' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-checkbox-group')).toHaveLength(1)
    expect(head).toMatch(/\[data-tobi=checkbox-group-item\]\{[^}]*min-height:44px/)
    expect(head).toMatch(/\[data-tobi=checkbox-group\]\[data-select-all\] \[data-tobi=checkbox-group-items\]\{padding-inline-start:/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*\[data-tobi=checkbox-group-item\] path\{transition:none/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=checkbox-group-item\] \.box\{background-color:var\(--glass-solid,Canvas\)/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*\.box\{background:Highlight!important/)
  })
})
