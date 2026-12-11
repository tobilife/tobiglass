// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarInput, ToolbarLink, type ToolbarProps, ToolbarSeparator, ToolbarToggle } from '../../src/react/toolbar'
import { attrsOf, body, count, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const bar = (props: Partial<ToolbarProps> = {}) =>
  h(
    Toolbar,
    { label: 'Text formatting', ...props },
    h(ToolbarToggle, { 'aria-label': 'Bold', className: 't-bold' }, h('svg', { id: 'b' })),
    h(ToolbarToggle, { 'aria-label': 'Italic', className: 't-italic', defaultPressed: true }, 'I'),
    h(ToolbarSeparator, { className: 't-sep' }),
    h(ToolbarButton, { className: 't-undo' }, 'Undo'),
    h(ToolbarButton, { className: 't-redo', disabled: true }, 'Redo'),
    h(ToolbarLink, { className: 't-help', href: '#help' }, 'Help'),
  )

describe('Toolbar', () => {
  it('is a toolbar named by its label, running across by default', () => {
    const html = body(bar())
    const a = attrsOf(html, 'data-tobi="toolbar"')
    expect(a.role).toBe('toolbar')
    expect(a['aria-label']).toBe('Text formatting')
    expect(a['aria-orientation']).toBe('horizontal')
    expect(a['data-orientation']).toBe('horizontal')
    expect(attrsOf(body(bar({ orientation: 'vertical' })), 'data-tobi="toolbar"')['aria-orientation']).toBe('vertical')
  })

  it('renders real buttons, a link and toggles with aria-pressed', () => {
    const html = body(bar())
    expect(tagOf(html, 'class="t-undo"')).toBe('button')
    expect(attrsOf(html, 'class="t-undo"')).toMatchObject({ type: 'button', 'data-tobi': 'toolbar-item' })
    expect(tagOf(html, 'class="t-help"')).toBe('a')
    expect(attrsOf(html, 'class="t-bold"')).toMatchObject({ 'aria-pressed': 'false', 'aria-label': 'Bold', 'data-tobi': 'toolbar-item' })
    expect(attrsOf(html, 'class="t-italic"')).toMatchObject({ 'aria-pressed': 'true', 'data-pressed': '' })
  })

  it('keeps one tab stop on the server, on the first item', () => {
    const html = body(bar())
    expect(count(html, 'tabindex="0"')).toBe(1)
    expect(attrsOf(html, 'class="t-bold"').tabindex).toBe('0')
    expect(attrsOf(html, 'class="t-undo"').tabindex).toBe('-1')
  })

  it('keeps a disabled button focusable with aria-disabled, so arrows still reach it', () => {
    const a = attrsOf(body(bar()), 'class="t-redo"')
    expect(a['aria-disabled']).toBe('true')
    expect(a).not.toHaveProperty('disabled')
  })

  it('draws the separator across the toolbar', () => {
    const a = attrsOf(body(bar()), 'class="t-sep"')
    expect(a).toMatchObject({ role: 'separator', 'aria-orientation': 'vertical', 'data-tobi': 'toolbar-separator' })
    expect(attrsOf(body(bar({ orientation: 'vertical' })), 'class="t-sep"')['aria-orientation']).toBe('horizontal')
  })

  it('groups items and takes a text input', () => {
    const html = body(h(Toolbar, { label: 'Find' }, h(ToolbarGroup, { 'aria-label': 'Search', className: 't-group' }, h(ToolbarInput, { 'aria-label': 'Find', name: 'q', defaultValue: 'glass' }))))
    expect(attrsOf(html, 'class="t-group"')).toMatchObject({ role: 'group', 'aria-label': 'Search', 'data-tobi': 'toolbar-group' })
    expect(tagOf(html, 'data-tobi="toolbar-input"')).toBe('input')
    expect(attrsOf(html, 'data-tobi="toolbar-input"')).toMatchObject({ name: 'q', value: 'glass', 'aria-label': 'Find' })
  })

  it('ships styles for reduced motion, reduced transparency and forced colours', () => {
    const html = page(bar())
    expect(html).toMatch(/<style[^>]*href="(?:[^"]* )?tobiglass-toolbar(?: [^"]*)?"/)
    const css = html.match(/<style[^>]*href="(?:[^"]* )?tobiglass-toolbar(?: [^"]*)?"[^>]*>([\s\S]*?)<\/style>/)?.[1] ?? ''
    expect(css).toContain('@media (prefers-reduced-motion:reduce)')
    expect(css).toContain('@media (prefers-reduced-transparency:reduce)')
    expect(css).toContain('@media (forced-colors:active)')
    expect(css).toContain('min-height:44px')
  })
})
