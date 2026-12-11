// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Menubar, MenubarContent, MenubarItem, MenubarMenu, type MenubarProps, MenubarShortcut, MenubarTrigger } from '../../src/react/menubar'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const menu = (name: string, cls: string, props: { disabled?: boolean } = {}) =>
  h(MenubarMenu, null, h(MenubarTrigger, { className: cls, ...props }, name), h(MenubarContent, null, h(MenubarItem, { value: `${cls}-a` }, 'First', h(MenubarShortcut, null, '⌘N'))))

const bar = (props: Partial<MenubarProps> = {}) => h(Menubar, { label: 'Application', ...props }, menu('File', 'm-file'), menu('Edit', 'm-edit'), menu('View', 'm-view'))

describe('Menubar', () => {
  it('is a menubar named by its label, running across by default', () => {
    const a = attrsOf(body(bar()), 'data-tobi="menubar"')
    expect(a.role).toBe('menubar')
    expect(a['aria-label']).toBe('Application')
    expect(a['aria-orientation']).toBe('horizontal')
    expect(attrsOf(body(bar({ orientation: 'vertical' })), 'data-tobi="menubar"')['aria-orientation']).toBe('vertical')
  })

  it('makes each menu name a menu item that opens a menu', () => {
    const html = body(bar())
    for (const cls of ['m-file', 'm-edit', 'm-view']) {
      const a = attrsOf(html, `class="${cls}"`)
      expect(a).toMatchObject({ role: 'menuitem', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'data-tobi': 'menubar-trigger', type: 'button' })
    }
  })

  it('renders one tab stop, on the first menu', () => {
    const html = body(bar())
    expect(count(html, 'tabindex="0"')).toBe(1)
    expect(attrsOf(html, 'class="m-file"').tabindex).toBe('0')
    expect(attrsOf(html, 'class="m-edit"').tabindex).toBe('-1')
  })

  it('keeps closed menus out of the server markup', () => {
    const html = body(bar())
    // 자리표시에서도 통과하지 않게: 닫힌 메뉴의 이름은 그려져 있어야 한다
    expect(attrsOf(html, 'class="m-file"')['aria-expanded']).toBe('false')
    expect(html).not.toContain('role="menu"')
    expect(html).not.toContain('First')
  })

  it('keeps a disabled menu focusable with aria-disabled, as the APG menubar asks', () => {
    const html = body(h(Menubar, { label: 'Application' }, menu('File', 'm-file'), menu('Edit', 'm-edit', { disabled: true })))
    const a = attrsOf(html, 'class="m-edit"')
    expect(a['aria-disabled']).toBe('true')
    expect(a).not.toHaveProperty('disabled')
  })

  it('ships styles for reduced motion, reduced transparency and forced colours', () => {
    const css = page(bar()).match(/<style[^>]*href="(?:[^"]* )?tobiglass-menubar(?: [^"]*)?"[^>]*>([\s\S]*?)<\/style>/)?.[1] ?? ''
    expect(css).toContain('@media (prefers-reduced-motion:reduce)')
    expect(css).toContain('@media (prefers-reduced-transparency:reduce)')
    expect(css).toContain('@media (forced-colors:active)')
    expect(css).toContain('min-height:44px')
  })
})
