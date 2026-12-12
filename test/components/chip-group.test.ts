// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Chip, ChipGroup } from '../../src/react/chip-group'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const chip = (value: string, extra: Record<string, unknown> = {}) => h(Chip, { key: value, value, ...extra } as never, value[0]!.toUpperCase() + value.slice(1))

const cuisine = (props: Record<string, unknown> = {}) => h(ChipGroup, { 'aria-label': 'Cuisine', multiple: true, ...props } as never, chip('thai'), chip('korean'), chip('mexican', { disabled: true }))

/** 칩의 여는 태그들 */
const chips = (html: string): string[] => html.match(/<button[^>]*data-tobi="chip"[^>]*>/g) ?? []
const attr = (tag: string, name: string): string | undefined => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]
const hidden = (html: string, name: string): (string | undefined)[] => (html.match(new RegExp(`<input[^>]*name="${name}"[^>]*>`, 'g')) ?? []).map((t) => (attr(t, 'type') === 'hidden' ? attr(t, 'value') : 'not hidden'))

describe('ChipGroup', () => {
  it('is a named group of toggle buttons', () => {
    const html = body(cuisine())
    const group = attrsOf(html, 'data-tobi="chip-group"')
    expect(group.role).toBe('group')
    expect(group['aria-label']).toBe('Cuisine')
    const tags = chips(html)
    expect(tags).toHaveLength(3)
    for (const tag of tags) expect(attr(tag, 'type')).toBe('button')
  })

  it('marks the pressed chips with aria-pressed and gives the first pressed one the tab stop', () => {
    const tags = chips(body(cuisine({ defaultValue: ['korean'] })))
    expect(tags.map((t) => attr(t, 'aria-pressed'))).toEqual(['false', 'true', 'false'])
    expect(tags.map((t) => (t.includes('data-pressed=""') ? 'on' : 'off'))).toEqual(['off', 'on', 'off'])
    expect(tags.slice(0, 2).map((t) => attr(t, 'tabindex'))).toEqual(['-1', '0'])
  })

  it('draws a hidden check before each label, so the label stays the name', () => {
    const html = body(cuisine())
    expect(count(html, '<svg data-tobi="chip-check" viewBox="0 0 24 24" aria-hidden="true">')).toBe(3)
    expect(html).toMatch(/aria-hidden="true"><path[^>]*><\/path><\/svg>Thai<\/button>/)
  })

  it('keeps a disabled chip focusable inside the group, marked with aria-disabled', () => {
    const mexican = chips(body(cuisine()))[2]!
    expect(attr(mexican, 'aria-disabled')).toBe('true')
    expect(mexican).toContain('data-disabled=""')
    expect(mexican).not.toMatch(/\sdisabled=""/)
  })

  it('submits each pressed value under its name, and nothing without a name', () => {
    expect(hidden(body(cuisine({ name: 'cuisine', defaultValue: ['thai', 'korean'] })), 'cuisine')).toEqual(['thai', 'korean'])
    expect(hidden(body(cuisine({ name: 'cuisine' })), 'cuisine')).toEqual([])
    expect(count(body(cuisine({ defaultValue: ['thai'] })), 'type="hidden"')).toBe(0)
  })

  it('puts its stylesheet in the head once: wrapping row, 44 point targets, reduced motion, reduced transparency, forced colours', () => {
    const html = page(cuisine(), cuisine({ 'aria-label': 'Other' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-chip-group')).toHaveLength(1)
    expect(head).toMatch(/\[data-tobi=chip-group\]\{[^}]*flex-wrap:wrap/)
    // 36px 칩 + 위아래 4px = 44pt
    expect(head).toMatch(/\[data-tobi=chip\]\{[^}]*height:36px/)
    expect(head).toMatch(/\[data-tobi=chip\]::before\{content:"";position:absolute;inset:-4px 0\}/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{\[data-tobi=chip-check\]\{transition:none/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=chip\]\{background-color:Canvas/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*\[data-pressed\]\{background:Highlight!important/)
  })
})
