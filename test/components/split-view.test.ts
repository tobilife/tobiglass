// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { SplitView, SplitViewHandle, SplitViewPanel } from '../../src/react/split-view'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const split = (props = {}, handle = {}) =>
  body(
    h(
      SplitView,
      props,
      h(SplitViewPanel, { id: 'side', defaultSize: 30, minSize: 20 }, 'Sidebar'),
      h(SplitViewHandle, handle),
      h(SplitViewPanel, { id: 'main' }, 'Main'),
    ),
  )

describe('SplitView', () => {
  it('lays panels out side by side by default', () => {
    const html = split()
    const root = attrsOf(html, 'data-tobi="split-view"')
    expect(root['data-orientation']).toBe('horizontal')
    expect(root.style).toMatch(/display:flex/)
    expect(root.style).toMatch(/flex-direction:row/)
    expect(count(html, 'data-tobi="split-view-panel"')).toBe(2)
    expect(attrsOf(html, 'id="side"')['data-tobi']).toBe('split-view-panel')
    // 서버는 기본 크기로 그린다
    expect(attrsOf(html, 'id="side"').style).toMatch(/30%/)
    expect(html).toMatch(/id="side"[^>]*>Sidebar<\/div>/)
  })

  it('puts a named separator between them, running across the layout', () => {
    const html = split()
    const handle = attrsOf(html, 'data-tobi="split-view-handle"')
    expect(handle.role).toBe('separator')
    expect(handle['aria-label']).toBe('Resize')
    expect(handle['aria-orientation']).toBe('vertical')
    // 값(aria-valuenow)이 생기기 전에는 탭 자리가 아니다: 서버 HTML에는 없다
    expect(handle).not.toHaveProperty('tabindex')
    expect(attrsOf(split({}, { label: 'Resize sidebar' }), 'data-tobi="split-view-handle"')['aria-label']).toBe('Resize sidebar')
  })

  it('stacks panels when vertical, with a horizontal separator', () => {
    const html = split({ orientation: 'vertical' })
    expect(attrsOf(html, 'data-tobi="split-view"').style).toMatch(/flex-direction:column/)
    const handle = attrsOf(html, 'data-tobi="split-view-handle"')
    expect(handle['aria-orientation']).toBe('horizontal')
    expect(handle['data-orientation']).toBe('vertical')
  })

  it('marks a disabled handle', () => {
    expect(attrsOf(split({}, { disabled: true }), 'data-tobi="split-view-handle"')['aria-disabled']).toBe('true')
  })

  it('ships a 44 pixel grab area, 12 for a mouse, a focus ring, reduced motion and forced colours', () => {
    const head = page(h(SplitView, null, h(SplitViewPanel, null, 'a'), h(SplitViewHandle), h(SplitViewPanel, null, 'b')))
    expect(head).toMatch(/\[data-tobi=split-view-handle\]\[data-orientation=horizontal\]\{width:44px/)
    expect(head).toMatch(/\[data-tobi=split-view-handle\]\[data-orientation=vertical\]\{height:44px/)
    expect(head).toMatch(/pointer:fine\)\{[^@]*\[data-orientation=horizontal\]\{width:12px;margin-inline:-5.5px\}[^@]*\[data-orientation=vertical\]\{height:12px;margin-block:-5.5px\}/)
    expect(head).toMatch(/\[data-tobi=split-view-handle\]:focus-visible\{outline:2px solid/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^@]*transition:none/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*forced-color-adjust:none[^@]*--_l:CanvasText;--_g:CanvasText/)
  })
})
