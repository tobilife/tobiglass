// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from '../../src/react/context-menu'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const menu = (root: Record<string, unknown> = {}, area: Record<string, unknown> = {}) =>
  h(
    ContextMenu,
    root as never,
    h(ContextMenuTrigger, { className: 'area', ...area } as never, 'Right-click here'),
    h(
      ContextMenuContent,
      null,
      h(ContextMenuItem, { value: 'copy' }, 'Copy', h(ContextMenuShortcut, null, '⌘C')),
      h(ContextMenuSeparator),
      h(ContextMenuCheckboxItem, { value: 'grid', defaultChecked: true }, 'Show grid'),
      h(ContextMenuItem, { value: 'delete', destructive: true }, 'Delete'),
    ),
  )

const head = (html: string): string => html.slice(0, html.indexOf('</head>'))

describe('ContextMenu', () => {
  it('renders the area as a plain region that opens a menu, with its content kept out while closed', () => {
    const html = body(menu())
    const area = attrsOf(html, 'data-tobi="context-menu-trigger"')
    expect(area['data-slot']).toBe('menu-context-trigger')
    expect(area.class).toBe('area')
    expect(area).toHaveProperty('data-closed')
    // 영역은 버튼이 아니다: 안의 내용이 그대로 읽힌다
    expect(area).not.toHaveProperty('role')
    expect(area).not.toHaveProperty('aria-haspopup')
    expect(html).toMatch(/data-tobi="context-menu-trigger"[^>]*>Right-click here<\/div>/)
    expect(html).not.toContain('role="menu"')
    expect(html).not.toContain('Show grid')
  })

  it('marks a disabled area, which leaves the browser its own menu', () => {
    expect(attrsOf(body(menu({}, { disabled: true })), 'data-tobi="context-menu-trigger"')).toHaveProperty('data-disabled')
    expect(attrsOf(body(menu()), 'data-tobi="context-menu-trigger"')).not.toHaveProperty('data-disabled')
  })

  it('renders an open menu as a glass menu of items with a check and a hidden shortcut', () => {
    const html = body(menu({ defaultOpen: true }))
    const panel = attrsOf(html, 'data-tobi="context-menu"')
    expect(panel.role).toBe('menu')
    expect(panel['data-slot']).toBe('menu-content')
    expect(count(html, 'role="menuitem"')).toBe(2)
    expect(html).toMatch(/role="menuitemcheckbox"[^>]*aria-checked="true"[^>]*><span data-slot="menu-item-indicator"[^>]*><svg/)
    expect(attrsOf(html, 'data-slot="menu-shortcut"')['aria-hidden']).toBe('true')
    expect(attrsOf(html, 'data-slot="menu-separator"').role).toBe('separator')
    expect(html).toMatch(/<div[^>]*data-destructive=""[^>]*>Delete</)
  })

  it('puts its stylesheet in the head once: 44 point rows, a focus ring, reduced motion, reduced transparency, forced colours', () => {
    const html = page(menu(), menu())
    const css = head(html)
    const names = [...css.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-context-menu')).toHaveLength(1)
    expect(css).toMatch(/\[data-tobi=context-menu\] \[data-slot=menu-trigger\]\)\{min-height:44px\}/)
    expect(css).toContain('[data-tobi=context-menu-trigger]:focus-visible{outline:2px solid var(--tobi-accent)')
    expect(css).toMatch(/@media \(prefers-reduced-motion:reduce\)\{\[data-slot=menu-content\]\[data-tobi=context-menu\]\{transition:opacity [^}]*\}[^@]*scale:1/)
    expect(css).toContain('@media (prefers-reduced-transparency:reduce){[data-slot=menu-content][data-tobi=context-menu]{background:Canvas}}')
    expect(css).toMatch(/@media \(forced-colors:active\)\{\[data-slot=menu-content\]\[data-tobi=context-menu\]\{border:1px solid CanvasText\}/)
  })
})
