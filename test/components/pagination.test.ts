// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Pagination } from '../../src/react/pagination'
import { attrsOf, body, count, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

/** 쪽 링크(또는 단추)의 여는 태그들 */
const pages = (html: string): string[] => html.match(/<[a-z]+[^>]*data-tobi="pagination-page"[^>]*>/g) ?? []

describe('Pagination', () => {
  it('is a navigation landmark named Pagination with a list', () => {
    const html = body(h(Pagination, { pageCount: 5 }))
    expect(tagOf(html, 'data-tobi="pagination"')).toBe('nav')
    expect(attrsOf(html, 'data-tobi="pagination"')['aria-label']).toBe('Pagination')
    // WebKit은 list-style:none인 목록의 역할을 버린다: 명시한다
    expect(tagOf(html, 'data-tobi="pagination-list"')).toBe('ul')
    expect(attrsOf(html, 'data-tobi="pagination-list"').role).toBe('list')
    expect(attrsOf(body(h(Pagination, { pageCount: 5, label: 'Results pages' })), 'data-tobi="pagination"')['aria-label']).toBe('Results pages')
  })

  it('shows every page of a short range as named buttons, the current one marked', () => {
    const html = body(h(Pagination, { pageCount: 5, defaultPage: 3 }))
    expect(pages(html)).toHaveLength(5)
    expect(tagOf(html, 'data-tobi="pagination-page"')).toBe('button')
    expect(attrsOf(html, 'aria-label="Page 1"').type).toBe('button')
    for (const n of [1, 2, 3, 4, 5]) expect(html).toContain(`aria-label="Page ${n}"`)
    expect(attrsOf(html, 'aria-label="Page 3"')['aria-current']).toBe('page')
    expect(count(html, 'aria-current="page"')).toBe(1)
    expect(html).toMatch(/aria-label="Page 3"[^>]*>3<\/button>/)
  })

  it('has named previous and next steps with chevrons hidden, disabled at the ends but focusable', () => {
    const first = body(h(Pagination, { pageCount: 5 }))
    const prev = attrsOf(first, 'aria-label="Previous page"')
    expect(prev['data-tobi']).toBe('pagination-step')
    expect(prev['aria-disabled']).toBe('true')
    expect(prev).not.toHaveProperty('disabled')
    expect(attrsOf(first, 'aria-label="Next page"')).not.toHaveProperty('aria-disabled')
    expect(first).toMatch(/aria-label="Previous page"[^>]*><svg[^>]*aria-hidden="true"/)
    const last = body(h(Pagination, { pageCount: 5, defaultPage: 5 }))
    expect(attrsOf(last, 'aria-label="Next page"')['aria-disabled']).toBe('true')
    const named = body(h(Pagination, { pageCount: 5, previousLabel: 'Newer', nextLabel: 'Older', getPageLabel: (n: number) => `Go to ${n}` }))
    expect(named).toContain('aria-label="Newer"')
    expect(named).toContain('aria-label="Older"')
    expect(named).toContain('aria-label="Go to 4"')
  })

  it('puts hidden ellipses in the gaps of a long range', () => {
    const html = body(h(Pagination, { pageCount: 20, defaultPage: 10 }))
    expect(pages(html).map((tag) => tag.match(/aria-label="Page (\d+)"/)?.[1])).toEqual(['1', '9', '10', '11', '20'])
    expect(count(html, 'data-tobi="pagination-ellipsis"')).toBe(2)
    expect(attrsOf(html, 'data-tobi="pagination-ellipsis"')['aria-hidden']).toBe('true')
    // 칸마다 목록 항목 하나: 이전, 쪽 다섯, 줄임 둘, 다음
    expect(count(html, '<li')).toBe(9)
  })

  it('renders links that work before scripts load when given getHref', () => {
    const html = body(h(Pagination, { pageCount: 10, defaultPage: 4, getHref: (n: number) => `?page=${n}` }))
    expect(tagOf(html, 'data-tobi="pagination-page"')).toBe('a')
    expect(attrsOf(html, 'aria-label="Page 5"').href).toBe('?page=5')
    expect(attrsOf(html, 'aria-label="Next page"').href).toBe('?page=5')
    expect(attrsOf(html, 'aria-label="Previous page"').href).toBe('?page=3')
    expect(attrsOf(html, 'aria-label="Page 4"')['aria-current']).toBe('page')
  })

  it('ships 44 pixel targets, mirrored chevrons, reduced motion and forced colours', () => {
    const head = page(h(Pagination, { pageCount: 3 }))
    expect(head).toMatch(/min-width:44px;height:44px/)
    expect(head).toMatch(/:dir\(rtl\) svg\{transform:scaleX\(-1\)\}/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^@]*transition:none/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*\[aria-current=page\]\{[^}]*background:Highlight/)
  })
})
