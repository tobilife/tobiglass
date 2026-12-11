// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, type NavigationMenuProps, NavigationMenuTrigger } from '../../src/react/navigation-menu'
import { attrsOf, body, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const nav = (props: Partial<NavigationMenuProps> = {}) =>
  h(
    NavigationMenu,
    props,
    h(
      NavigationMenuList,
      null,
      h(
        NavigationMenuItem,
        { value: 'products', className: 'n-item' },
        h(NavigationMenuTrigger, { className: 'n-products' }, 'Products'),
        h(NavigationMenuContent, { className: 'n-panel' }, h('ul', null, h('li', null, h(NavigationMenuLink, { href: '#glass' }, 'Glass')))),
      ),
      h(NavigationMenuItem, { value: 'pricing' }, h(NavigationMenuLink, { href: '#pricing', current: true, className: 'n-pricing' }, 'Pricing')),
      h(NavigationMenuItem, { value: 'blog' }, h(NavigationMenuLink, { href: '#blog', className: 'n-blog' }, 'Blog')),
    ),
  )

describe('NavigationMenu', () => {
  it('is a navigation landmark named Main, with a list of items', () => {
    const html = body(nav())
    expect(tagOf(html, 'data-tobi="navigation-menu"')).toBe('nav')
    expect(attrsOf(html, 'data-tobi="navigation-menu"')['aria-label']).toBe('Main')
    expect(attrsOf(body(nav({ label: 'Docs' })), 'data-tobi="navigation-menu"')['aria-label']).toBe('Docs')
    expect(tagOf(html, 'data-tobi="navigation-menu-list"')).toBe('ul')
    // WebKit은 list-style:none인 목록의 역할을 버린다: 명시한다
    expect(attrsOf(html, 'data-tobi="navigation-menu-list"').role).toBe('list')
    expect(tagOf(html, 'class="n-item"')).toBe('li')
  })

  it('opens a panel with a collapsed disclosure button and a hidden chevron', () => {
    const html = body(nav())
    expect(tagOf(html, 'class="n-products"')).toBe('button')
    expect(attrsOf(html, 'class="n-products"')).toMatchObject({ type: 'button', 'aria-expanded': 'false', 'data-tobi': 'navigation-menu-trigger' })
    expect(attrsOf(html, 'data-tobi="navigation-menu-chevron"')['aria-hidden']).toBe('true')
    // 닫힌 판은 서버 마크업에 없다
    expect(html).not.toContain('n-panel')
    expect(html).not.toContain('#glass')
  })

  it('marks the current page on its link, and only there', () => {
    const html = body(nav())
    expect(tagOf(html, 'class="n-pricing"')).toBe('a')
    expect(attrsOf(html, 'class="n-pricing"')).toMatchObject({ href: '#pricing', 'aria-current': 'page', 'data-current': '' })
    expect(attrsOf(html, 'class="n-blog"')).not.toHaveProperty('aria-current')
  })

  it('ships styles for reduced motion, reduced transparency, forced colours and right to left', () => {
    const css = page(nav()).match(/<style[^>]*href="(?:[^"]* )?tobiglass-navigation-menu(?: [^"]*)?"[^>]*>([\s\S]*?)<\/style>/)?.[1] ?? ''
    expect(css).toContain('@media (prefers-reduced-motion:reduce)')
    expect(css).toContain('@media (prefers-reduced-transparency:reduce)')
    expect(css).toContain('@media (forced-colors:active)')
    expect(css).toContain(':dir(rtl)')
    expect(css).toContain('min-height:44px')
  })
})
