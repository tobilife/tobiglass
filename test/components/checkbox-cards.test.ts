// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { CheckboxCard, CheckboxCards } from '../../src/react/checkbox-cards'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const card = (value: string, extra: Record<string, unknown> = {}) => h(CheckboxCard, { key: value, value, ...extra } as never, value[0]!.toUpperCase() + value.slice(1))

const addons = (props: Record<string, unknown> = {}) =>
  h(CheckboxCards, { 'aria-label': 'Add-ons', name: 'addons', ...props } as never, card('backups', { description: 'Every night' }), card('support'), card('domain', { disabled: true }))

/** 카드(role="checkbox")의 여는 태그들 */
const cards = (html: string): string[] => html.match(/<button[^>]*data-tobi="checkbox-card"[^>]*>/g) ?? []
const attr = (tag: string, name: string): string | undefined => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]
const textOf = (html: string, id: string): string | undefined => html.match(new RegExp(`id="${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>([^<]*)<`))?.[1]

describe('CheckboxCards', () => {
  it('is a named group of checkbox card buttons', () => {
    const html = body(addons())
    const group = attrsOf(html, 'data-tobi="checkbox-cards"')
    expect(group.role).toBe('group')
    expect(group['aria-label']).toBe('Add-ons')
    const tags = cards(html)
    expect(tags).toHaveLength(3)
    for (const tag of tags) {
      expect(attr(tag, 'role')).toBe('checkbox')
      expect(attr(tag, 'type')).toBe('button')
    }
  })

  it('names each card by its title and describes it by its description', () => {
    const html = body(addons())
    const tags = cards(html)
    expect(tags.map((t) => textOf(html, attr(t, 'aria-labelledby')!))).toEqual(['Backups', 'Support', 'Domain'])
    expect(textOf(html, attr(tags[0]!, 'aria-describedby')!)).toBe('Every night')
    expect(attr(tags[1]!, 'aria-describedby')).toBeUndefined()
    expect(count(html, 'class="mark" aria-hidden="true"')).toBe(3)
  })

  it('checks cards independently, each its own tab stop', () => {
    const tags = cards(body(addons({ defaultValue: ['backups', 'support'] })))
    expect(tags.map((t) => attr(t, 'aria-checked'))).toEqual(['true', 'true', 'false'])
    expect(tags.map((t) => (t.includes('data-checked=""') ? 'on' : 'off'))).toEqual(['on', 'on', 'off'])
    // 체크박스는 저마다 탭 자리다: 탭 순서를 막는 tabindex가 없다
    expect(tags.map((t) => attr(t, 'tabindex') ?? 'native')).not.toContain('-1')
  })

  it('disables one card like a native checkbox', () => {
    const domain = cards(body(addons()))[2]!
    expect(domain).toContain('disabled=""')
    expect(domain).toContain('data-disabled=""')
  })

  it('submits every checked card under the group name', () => {
    const html = body(addons({ defaultValue: ['support'] }))
    const inputs = html.match(/<input[^>]*name="addons"[^>]*>/g) ?? []
    expect(inputs.map((t) => attr(t, 'value'))).toEqual(['backups', 'support', 'domain'])
    expect(inputs.map((t) => /\schecked=""/.test(t))).toEqual([false, true, false])
  })

  it('puts its stylesheet in the head once: wrapping grid, 44 point cards, reduced motion, reduced transparency, forced colours', () => {
    const html = page(addons(), addons({ 'aria-label': 'Other' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-checkbox-cards')).toHaveLength(1)
    expect(head).toMatch(/\[data-tobi=checkbox-cards\]\{[^}]*grid-template-columns:repeat\(auto-fill/)
    expect(head).toMatch(/\[data-tobi=checkbox-card\]\{[^}]*min-height:44px/)
    expect(head).toMatch(/\[data-tobi=checkbox-card\] \.mark\{[^}]*inset-inline-end:/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*\[data-tobi=checkbox-card\] path\{transition:none/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=checkbox-card\]\{background-color:Canvas/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*\[data-checked\]\{border-color:Highlight/)
  })
})
