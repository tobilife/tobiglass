// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { RadioCard, RadioCards } from '../../src/react/radio-cards'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const card = (value: string, extra: Record<string, unknown> = {}) => h(RadioCard, { key: value, value, ...extra } as never, value[0]!.toUpperCase() + value.slice(1))

const plans = (props: Record<string, unknown> = {}) =>
  h(RadioCards, { 'aria-label': 'Plan', name: 'plan', ...props } as never, card('starter', { description: 'One person' }), card('team', { description: 'Up to 10 people' }), card('business', { disabled: true }))

/** 카드(role="radio")의 여는 태그들 */
const cards = (html: string): string[] => html.match(/<button[^>]*data-tobi="radio-card"[^>]*>/g) ?? []
const attr = (tag: string, name: string): string | undefined => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]
const textOf = (html: string, id: string): string | undefined => html.match(new RegExp(`id="${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>([^<]*)<`))?.[1]

describe('RadioCards', () => {
  it('is a named radio group of card buttons', () => {
    const html = body(plans())
    const group = attrsOf(html, 'data-tobi="radio-cards"')
    expect(group.role).toBe('radiogroup')
    expect(group['aria-label']).toBe('Plan')
    const tags = cards(html)
    expect(tags).toHaveLength(3)
    for (const tag of tags) {
      expect(attr(tag, 'role')).toBe('radio')
      expect(attr(tag, 'type')).toBe('button')
    }
  })

  it('names each card by its title and describes it by its description, never by both', () => {
    const html = body(plans())
    const tags = cards(html)
    expect(tags.map((t) => textOf(html, attr(t, 'aria-labelledby')!))).toEqual(['Starter', 'Team', 'Business'])
    expect(textOf(html, attr(tags[1]!, 'aria-describedby')!)).toBe('Up to 10 people')
    expect(attr(tags[2]!, 'aria-describedby')).toBeUndefined()
    // 체크 표시는 꾸밈이다
    expect(count(html, 'class="mark" aria-hidden="true"')).toBe(3)
    expect(count(html, '<path pathLength="1"')).toBe(3)
  })

  it('checks the chosen card and gives it the one tab stop', () => {
    const tags = cards(body(plans({ defaultValue: 'team' })))
    expect(tags.map((t) => attr(t, 'aria-checked'))).toEqual(['false', 'true', 'false'])
    expect(tags.map((t) => (t.includes('data-checked=""') ? 'on' : 'off'))).toEqual(['off', 'on', 'off'])
    expect(tags.slice(0, 2).map((t) => attr(t, 'tabindex'))).toEqual(['-1', '0'])
  })

  it('with nothing chosen, puts the tab stop on the first card', () => {
    const tags = cards(body(plans()))
    expect(tags.slice(0, 2).map((t) => attr(t, 'tabindex'))).toEqual(['0', '-1'])
  })

  it('disables a card like a native radio', () => {
    const business = cards(body(plans()))[2]!
    expect(business).toContain('disabled=""')
    expect(attr(business, 'aria-disabled')).toBe('true')
  })

  it('submits the chosen value under its name through native radios', () => {
    const html = body(plans({ defaultValue: 'starter' }))
    const radios = html.match(/<input[^>]*type="radio"[^>]*>/g) ?? []
    expect(radios.map((t) => attr(t, 'value'))).toEqual(['starter', 'team', 'business'])
    for (const radio of radios) expect(attr(radio, 'name')).toBe('plan')
    expect(radios.map((t) => /\schecked=""/.test(t))).toEqual([true, false, false])
  })

  it('puts its stylesheet in the head once: wrapping grid, 44 point cards, reduced motion, reduced transparency, forced colours', () => {
    const html = page(plans(), plans({ 'aria-label': 'Other' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-radio-cards')).toHaveLength(1)
    expect(head).toMatch(/\[data-tobi=radio-cards\]\{[^}]*grid-template-columns:repeat\(auto-fill/)
    expect(head).toMatch(/\[data-tobi=radio-card\]\{[^}]*min-height:44px/)
    expect(head).toMatch(/\[data-tobi=radio-card\] \.mark\{[^}]*inset-inline-end:/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*\[data-tobi=radio-card\] path\{transition:none/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=radio-card\]\{background-color:Canvas/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*\[data-checked\]\{border-color:Highlight/)
  })
})
