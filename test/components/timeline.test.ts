// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Timeline, TimelineDescription, TimelineItem, TimelineTime, TimelineTitle } from '../../src/react/timeline'
import { attrsOf, body, count, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const event = (title: string, status?: string, extra: Record<string, unknown> = {}) =>
  h(TimelineItem, { key: title, status, ...extra } as never, h(TimelineTitle, null, title), h(TimelineTime, { dateTime: '2026-12-01T09:30' }, 'Dec 1'), h(TimelineDescription, null, `${title} note`))

const order = (props: Record<string, unknown> = {}) =>
  h(Timeline, { 'aria-label': 'Order history', ...props } as never, event('Ordered', 'complete'), event('Shipped', 'current'), event('Delivered', 'upcoming'))

/** 항목(data-slot="timeline-item")의 여는 태그들 */
const items = (html: string): string[] => html.match(/<[a-z]+[^>]*data-slot="timeline-item"[^>]*>/g) ?? []
const attr = (tag: string, name: string): string | undefined => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]

describe('Timeline', () => {
  it('is a named ordered list of list items', () => {
    const html = body(order())
    expect(tagOf(html, 'data-tobi="timeline"')).toBe('ol')
    const root = attrsOf(html, 'data-tobi="timeline"')
    expect(root.role).toBe('list')
    expect(root['aria-label']).toBe('Order history')
    const all = items(html)
    expect(all).toHaveLength(3)
    for (const tag of all) {
      expect(tag.startsWith('<li')).toBe(true)
      expect(attr(tag, 'role')).toBe('listitem')
    }
  })

  it('names each event by its title and marks the current step', () => {
    const html = body(order())
    const [ordered, shipped, delivered] = items(html)
    expect(attrsOf(html, `id="${attr(shipped!, 'aria-labelledby')}"`)['data-slot']).toBe('timeline-title')
    expect(attr(shipped!, 'aria-current')).toBe('step')
    expect(attr(ordered!, 'aria-current')).toBeUndefined()
    expect(ordered).toContain('data-complete=""')
    expect(delivered).toContain('data-upcoming=""')
  })

  // 서버에서는 첫 항목이 탭 자리를 맡고, 붙은 뒤에 지금 일로 옮긴다 (브라우저 시험이 본다)
  it('keeps one tab stop', () => {
    const all = items(body(order()))
    expect(all.map((t) => attr(t, 'tabindex')).filter((t) => t === '0')).toHaveLength(1)
    expect(all.every((t) => attr(t, 'tabindex') !== undefined)).toBe(true)
  })

  it('puts the time in a time element', () => {
    const html = body(order())
    expect(tagOf(html, 'data-slot="timeline-time"')).toBe('time')
    expect(attrsOf(html, 'data-slot="timeline-time"').datetime).toBe('2026-12-01T09:30')
  })

  it('draws a hidden dot and line for every event, with its status', () => {
    const html = body(order())
    expect(count(html, 'data-tobi="timeline-marker"')).toBe(3)
    expect(count(html, 'data-tobi="timeline-connector"')).toBe(3)
    const marker = attrsOf(html, 'data-tobi="timeline-marker"')
    expect(marker['aria-hidden']).toBe('true')
    expect(marker).toHaveProperty('data-complete')
    expect(attrsOf(html, 'data-tobi="timeline-connector"')['aria-hidden']).toBe('true')
    // 끝난 일의 점에만 체크가 보인다 (CSS); 직접 준 표시는 그 대신 들어간다
    expect(body(h(Timeline, { 'aria-label': 'x' } as never, event('A', 'complete', { marker: h('b', { id: 'mine' }) })))).toContain('<b id="mine"></b>')
  })

  it('stays a plain feed of articles when it is a feed', () => {
    const html = body(order({ feed: true }))
    expect(tagOf(html, 'data-tobi="timeline"')).toBe('div')
    expect(attrsOf(html, 'data-tobi="timeline"').role).toBe('feed')
    expect(items(html).every((t) => attr(t, 'role') === 'article' && !t.startsWith('<li'))).toBe(true)
  })

  it('puts its stylesheet in the head once: logical line, no line after the last event, forced colours', () => {
    const html = page(order(), order({ 'aria-label': 'Other' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-timeline')).toHaveLength(1)
    expect(head).toMatch(/\[data-tobi=timeline-connector\]\{position:absolute;inset-block:[^;]*;inset-inline-start:/)
    expect(head).toMatch(/:last-child(>|&gt;)\[data-tobi=timeline-connector\]\{display:none\}/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*\[data-tobi=timeline-connector\]\{background:CanvasText/)
  })
})
