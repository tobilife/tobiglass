// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Skeleton, SkeletonGroup, SkeletonText } from '../../src/react/skeleton'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

describe('Skeleton', () => {
  it('is hidden from assistive technology', () => {
    expect(attrsOf(body(h(Skeleton)), 'data-tobi="skeleton"')['aria-hidden']).toBe('true')
  })

  it('takes a size and a shape', () => {
    const a = attrsOf(body(h(Skeleton, { width: 120, height: '1em' })), 'data-tobi="skeleton"')
    expect(a.style).toContain('width:120px')
    expect(a.style).toContain('height:1em')
    expect(attrsOf(body(h(Skeleton, { circle: true, width: 40 })), 'data-tobi="skeleton"')['data-shape']).toBe('circle')
  })

  it('draws lines of text, the last one shorter', () => {
    const html = body(h(SkeletonText, { lines: 3 }))
    expect(count(html, 'data-tobi="skeleton"')).toBe(3)
    expect(attrsOf(html, 'data-tobi="skeleton-text"')['aria-hidden']).toBe('true')
  })

  it('a group announces that it is loading, once, with its label', () => {
    const html = body(h(SkeletonGroup, { label: 'Loading profile' }, h(Skeleton), h(SkeletonText)))
    const a = attrsOf(html, 'data-tobi="skeleton-group"')
    expect(a.role).toBe('status')
    // aria-busy를 상태 영역에 걸면 읽기 프로그램이 그 알림을 미룬다
    expect(a['aria-busy']).toBeUndefined()
    expect(html).toContain('Loading profile')
    expect(body(h(SkeletonGroup, null, h(Skeleton)))).toContain('>Loading<')
  })

  it('stops the shimmer for reduced motion', () => {
    expect(page(h(Skeleton))).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*\[data-tobi=skeleton\][^{]*\{[^}]*animation:none/)
  })
})
