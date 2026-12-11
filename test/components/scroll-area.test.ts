// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { ScrollArea } from '../../src/react/scroll-area'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const lines = Array.from({ length: 3 }, (_, i) => h('p', { key: i }, `Line ${i + 1}`))

describe('ScrollArea', () => {
  it('wraps the content in a native scroller that is a named region', () => {
    const html = body(h(ScrollArea, { label: 'Release notes' }, lines))
    const root = attrsOf(html, 'data-tobi="scroll-area"')
    expect(root.style).toMatch(/position:relative/)
    const view = attrsOf(html, 'data-tobi="scroll-area-viewport"')
    expect(view.role).toBe('region')
    expect(view['aria-label']).toBe('Release notes')
    expect(view.style).toMatch(/overflow:auto/)
    expect(html).toMatch(/data-tobi="scroll-area-viewport"[^>]*><div[^>]*data-tobi="scroll-area-content"[^>]*><p>Line 1<\/p>/)
  })

  it('draws one vertical scrollbar by default, hidden from screen readers, with a thumb', () => {
    const html = body(h(ScrollArea, { label: 'Notes' }, lines))
    expect(count(html, 'data-tobi="scroll-area-bar"')).toBe(1)
    const bar = attrsOf(html, 'data-tobi="scroll-area-bar"')
    expect(bar['aria-hidden']).toBe('true')
    expect(bar['data-orientation']).toBe('vertical')
    expect(html).toMatch(/data-tobi="scroll-area-bar"[^>]*><div[^>]*data-tobi="scroll-area-thumb"/)
    expect(count(html, 'data-tobi="scroll-area-corner"')).toBe(0)
  })

  it('draws the bars the orientation asks for, with a corner where two meet', () => {
    const wide = body(h(ScrollArea, { label: 'Table', orientation: 'horizontal' }, lines))
    expect(count(wide, 'data-tobi="scroll-area-bar"')).toBe(1)
    expect(attrsOf(wide, 'data-tobi="scroll-area-bar"')['data-orientation']).toBe('horizontal')
    const both = body(h(ScrollArea, { label: 'Map', orientation: 'both' }, lines))
    expect(count(both, 'data-tobi="scroll-area-bar"')).toBe(2)
    expect(both).toContain('data-orientation="horizontal"')
    expect(both).toContain('data-orientation="vertical"')
    expect(attrsOf(both, 'data-tobi="scroll-area-corner"')['aria-hidden']).toBe('true')
  })

  it('passes its own props to the root', () => {
    const root = attrsOf(body(h(ScrollArea, { label: 'Notes', id: 'notes', className: 'box' }, lines)), 'data-tobi="scroll-area"')
    expect(root.id).toBe('notes')
    expect(root.class).toBe('box')
  })

  it('ships a focus ring, reduced motion, reduced transparency and forced colours', () => {
    const head = page(h(ScrollArea, { label: 'Notes' }, lines))
    expect(head).toMatch(/\[data-tobi=scroll-area-viewport\]:focus-visible\{outline:2px solid/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^@]*\[data-tobi=scroll-area-thumb\]\{transition:none/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{[^@]*\[data-tobi=scroll-area-thumb\]\{background:/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*\[data-tobi=scroll-area-thumb\]\{forced-color-adjust:none;background:CanvasText/)
  })
})
