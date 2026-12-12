// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { HoverCard, HoverCardContent, HoverCardTrigger } from '../../src/react/hover-card'
import { attrsOf, body, count, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const card = (props: Record<string, unknown> = {}) =>
  h(HoverCard, props as never, h(HoverCardTrigger, { href: '/ada' } as never, '@ada'), h(HoverCardContent, null, h('strong', null, 'Ada Lovelace'), h('a', { href: '/ada/follow' }, 'Follow')))

/** <head>의 스타일 (React가 같은 우선순위의 스타일을 한 태그로 모을 수 있어 태그를 가리지 않는다) */
const css = (html: string): string => html.slice(0, html.indexOf('</head>'))

describe('HoverCard', () => {
  it('is a real link that marks itself as the trigger of a closed card', () => {
    const html = body(card())
    expect(tagOf(html, 'data-tobi="hover-card-trigger"')).toBe('a')
    const a = attrsOf(html, 'data-tobi="hover-card-trigger"')
    expect(a.href).toBe('/ada')
    expect(a['data-slot']).toBe('hover-card-trigger')
    expect(a).toHaveProperty('data-closed')
    // 링크다: 버튼 역할이나 팝업 표시로 바꾸지 않는다
    expect(a).not.toHaveProperty('role')
    expect(a).not.toHaveProperty('type')
    expect(html).toMatch(/data-tobi="hover-card-trigger"[^>]*>@ada<\/a>/)
  })

  it('keeps a closed card out of the markup', () => {
    const html = body(card())
    expect(html).not.toContain('Ada Lovelace')
    expect(html).not.toContain('data-tobi="hover-card"')
  })

  it('renders an open card as a glass panel with no role of its own', () => {
    const html = body(card({ defaultOpen: true }))
    const panel = attrsOf(html, 'data-tobi="hover-card"')
    expect(panel['data-slot']).toBe('hover-card-content')
    expect(panel).toHaveProperty('data-open')
    // 미리보기는 대화상자가 아니다: 링크 뒤에 읽히는 보통 내용이다
    expect(panel).not.toHaveProperty('role')
    expect(panel).not.toHaveProperty('aria-modal')
    expect(html).toContain('Ada Lovelace')
    expect(attrsOf(html, 'data-tobi="hover-card-trigger"')).toHaveProperty('data-open')
  })

  it('puts its stylesheet and tokens in the head once', () => {
    const html = page(card(), card())
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-hover-card')).toHaveLength(1)
    expect(names.filter((n) => n === 'tobiglass-tokens')).toHaveLength(1)
    expect(count(head, '[data-tobi=hover-card-trigger]:focus-visible{outline:2px solid var(--tobi-accent)')).toBe(1)
  })

  it('draws the house popup glass and drops motion, transparency and colour under user preferences', () => {
    const style = css(page(card()))
    expect(style).toMatch(/\[data-slot=hover-card-content\]\[data-tobi=hover-card\]\{[^}]*--glass-tint:var\(--popup-tint,var\(--tobi-panel\)\)/)
    expect(style).toMatch(/@media \(prefers-reduced-motion:reduce\)\{[^@]*\{transition:opacity [^}]*\}[^@]*scale:1/)
    expect(style).toMatch(/@media \(prefers-reduced-transparency:reduce\)\{\[data-slot=hover-card-content\]\[data-tobi=hover-card\]\{background:Canvas\}/)
    expect(style).toMatch(/@media \(forced-colors:active\)\{[^@]*border:1px solid CanvasText/)
  })
})
