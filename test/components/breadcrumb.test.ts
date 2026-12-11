// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Breadcrumb, BreadcrumbEllipsis, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage } from '../../src/react/breadcrumb'
import { attrsOf, body, failOnReactWarnings, tagOf } from './helpers'

failOnReactWarnings()

const trail = (props = {}) =>
  body(
    h(
      Breadcrumb,
      props,
      h(BreadcrumbItem, null, h(BreadcrumbLink, { href: '/' }, 'Home')),
      h(BreadcrumbItem, null, h(BreadcrumbEllipsis)),
      h(BreadcrumbItem, null, h(BreadcrumbPage, null, 'Shoes')),
    ),
  )

describe('Breadcrumb', () => {
  it('is a navigation landmark named Breadcrumb with an ordered list', () => {
    const html = trail()
    expect(tagOf(html, 'data-tobi="breadcrumb"')).toBe('nav')
    expect(attrsOf(html, 'data-tobi="breadcrumb"')['aria-label']).toBe('Breadcrumb')
    expect(html).toMatch(/<nav[^>]*><ol[^>]*>(<li[^>]*>.*?<\/li>){3}<\/ol><\/nav>/)
    // WebKit은 list-style:none인 목록의 역할을 버린다: 명시한다
    expect(attrsOf(html, 'data-tobi="breadcrumb-list"').role).toBe('list')
    expect(attrsOf(trail({ label: 'You are here' }), 'data-tobi="breadcrumb"')['aria-label']).toBe('You are here')
  })

  it('links are anchors, the current page is marked and is not a link', () => {
    const html = trail()
    expect(html).toMatch(/<a[^>]*href="\/"[^>]*>Home<\/a>/)
    const page = attrsOf(html, 'data-tobi="breadcrumb-page"')
    expect(page['aria-current']).toBe('page')
    expect(tagOf(html, 'data-tobi="breadcrumb-page"')).toBe('span')
  })

  it('the ellipsis names the hidden pages', () => {
    expect(attrsOf(trail(), 'data-tobi="breadcrumb-ellipsis"')).toMatchObject({ role: 'img', 'aria-label': 'More pages' })
  })
})
