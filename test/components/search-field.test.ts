// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { SearchField } from '../../src/react/search-field'
import { attrsOf, body, count, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

describe('SearchField', () => {
  it('is a search input inside one well, named by aria-label', () => {
    const html = body(h(SearchField, { 'aria-label': 'Search docs', name: 'q', placeholder: 'Search' }))
    expect(tagOf(html, 'data-tobi="search-field"')).toBe('div')
    expect(tagOf(html, 'data-tobi="search-field-input"')).toBe('input')
    expect(attrsOf(html, 'data-tobi="search-field-input"')).toMatchObject({ type: 'search', 'aria-label': 'Search docs', name: 'q', placeholder: 'Search' })
    // React가 속성 이름을 어떻게 쓰든 (enterKeyHint, enterkeyhint)
    expect(html).toMatch(/enterkeyhint="search"/i)
    // 우물이 입력 칸을 감싼다
    expect(html.indexOf('data-tobi="search-field"')).toBeLessThan(html.indexOf('data-tobi="search-field-input"'))
  })

  it('keeps type="search" so the role stays searchbox', () => {
    const html = body(h(SearchField, { 'aria-label': 'x', type: 'text' } as never))
    expect(attrsOf(html, 'data-tobi="search-field-input"').type).toBe('search')
  })

  it('draws the magnifier hidden from screen readers', () => {
    const html = body(h(SearchField, { 'aria-label': 'x' }))
    expect(tagOf(html, 'data-tobi="search-field-icon"')).toBe('svg')
    expect(attrsOf(html, 'data-tobi="search-field-icon"')['aria-hidden']).toBe('true')
  })

  it('renders no clear button on the server, even with text: it appears once the page runs', () => {
    const html = body(h(SearchField, { 'aria-label': 'x', defaultValue: 'glass' }))
    expect(attrsOf(html, 'data-tobi="search-field-input"').value).toBe('glass')
    expect(html).not.toContain('data-tobi="search-field-clear"')
    expect(html).not.toContain('<button')
  })

  it('puts className and style on the well and the rest on the input', () => {
    const html = body(h(SearchField, { 'aria-label': 'x', id: 'q', className: 'c', style: { width: 300 }, disabled: true }))
    expect(attrsOf(html, 'data-tobi="search-field"')).toMatchObject({ class: 'c', style: 'width:300px' })
    expect(attrsOf(html, 'data-tobi="search-field-input"')).toMatchObject({ id: 'q' })
    expect(attrsOf(html, 'data-tobi="search-field-input"')).toHaveProperty('disabled')
  })

  it('puts its stylesheet in the head once, hiding the native clear and respecting motion and forced colours', () => {
    const html = page(h(SearchField, { 'aria-label': 'a' }), h(SearchField, { 'aria-label': 'b' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-search-field')).toHaveLength(1)
    expect(count(head, '::-webkit-search-cancel-button')).toBe(1)
    expect(head).toMatch(/\[data-tobi=search-field\]:focus-within\{/)
    expect(head).toMatch(/\[data-tobi=search-field-clear\]::before\{[^}]*inset:-8px/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*\[data-tobi=search-field\][^{]*\{[^}]*transition:none/)
    expect(head).toMatch(/forced-colors:active\)\{\[data-tobi=search-field\]\{border-color:CanvasText/)
    // --tobi-well은 비친다: 투명도를 줄이면 단단한 바탕
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=search-field\]\{background:Canvas/)
  })
})
