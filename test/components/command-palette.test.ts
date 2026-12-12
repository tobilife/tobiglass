// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { CommandPalette, CommandPaletteContent, CommandPaletteGroup, CommandPaletteItem, CommandPaletteSeparator, CommandPaletteTrigger } from '../../src/react/command-palette'
import { attrsOf, body, count, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const palette = (root: Record<string, unknown> = {}, trigger: Record<string, unknown> = {}) =>
  h(
    CommandPalette,
    root as never,
    h(CommandPaletteTrigger, trigger as never, 'Search commands'),
    h(
      CommandPaletteContent,
      { label: 'Command palette', placeholder: 'Type a command or search…' },
      h(CommandPaletteGroup, { heading: 'Files' }, h(CommandPaletteItem, { value: 'new-file', shortcut: 'mod+n' }, 'New file'), h(CommandPaletteItem, { value: 'print', disabled: true }, 'Print')),
      h(CommandPaletteSeparator),
      h(CommandPaletteGroup, { heading: 'Settings' }, h(CommandPaletteItem, { value: 'theme', keywords: ['dark', 'light'] }, 'Change theme')),
    ),
  )

const head = (html: string): string => html.slice(0, html.indexOf('</head>'))
/** role="option"인 여는 태그들 */
const options = (html: string): string[] => html.match(/<[a-z]+[^>]*role="option"[^>]*>/g) ?? []

describe('CommandPalette', () => {
  it('renders a closed palette as a button that opens a dialog, with its shortcut', () => {
    const html = body(palette())
    expect(tagOf(html, 'data-tobi="command-palette-trigger"')).toBe('button')
    const button = attrsOf(html, 'data-tobi="command-palette-trigger"')
    expect(button['aria-haspopup']).toBe('dialog')
    expect(button.type).toBe('button')
    // 서버는 중립 이름으로 그린다: 맥은 붙은 뒤 Meta로 바뀐다
    expect(button['aria-keyshortcuts']).toBe('Control+K')
    expect(attrsOf(html, 'data-slot="dialog-shortcut"')['aria-hidden']).toBe('true')
    expect(html).toMatch(/data-tobi="command-palette-trigger"[^>]*><svg[^>]*aria-hidden="true"/)
    expect(html).not.toContain('role="dialog"')
    expect(html).not.toContain('New file')
  })

  it('takes another shortcut', () => {
    expect(attrsOf(body(palette({}, { shortcut: 'mod+p' })), 'data-tobi="command-palette-trigger"')['aria-keyshortcuts']).toBe('Control+P')
  })

  it('opens as a modal glass dialog named by its hidden title', () => {
    const html = body(palette({ defaultOpen: true }))
    const dialog = attrsOf(html, 'data-tobi="command-palette"')
    expect(dialog.role).toBe('dialog')
    expect(dialog['aria-modal']).toBe('true')
    const title = attrsOf(html, 'data-tobi="command-palette-title"')
    expect(dialog['aria-labelledby']).toBe(title.id)
    expect(html).toMatch(/data-tobi="command-palette-title"[^>]*>Command palette</)
    expect(attrsOf(html, 'data-tobi="command-palette-backdrop"')['data-slot']).toBe('dialog-backdrop')
  })

  it('puts a named search combobox over a listbox of commands', () => {
    const html = body(palette({ defaultOpen: true }))
    const input = attrsOf(html, 'data-slot="command-input"')
    expect(tagOf(html, 'data-slot="command-input"')).toBe('input')
    expect(input.role).toBe('combobox')
    expect(input['aria-label']).toBe('Search commands')
    expect(input.placeholder).toBe('Type a command or search…')
    expect(input['aria-autocomplete']).toBe('list')
    const list = attrsOf(html, 'role="listbox"')
    expect(input['aria-controls']).toBe(list.id)
    expect(options(html)).toHaveLength(3)
    // 검색칸의 돋보기는 장식이다
    expect(html).toMatch(/data-tobi="command-palette-search"[^>]*><svg[^>]*aria-hidden="true"/)
  })

  it('groups commands under their headings, hides the separator from screen readers and marks a disabled command', () => {
    const html = body(palette({ defaultOpen: true }))
    // 묶음 이름과 묶음의 이음(aria-labelledby)은 붙은 뒤에 선다: 브라우저 시험이 본다
    expect(html.match(/<div[^>]*role="group"[^>]*>/g) ?? []).toHaveLength(2)
    expect(html).toMatch(/data-slot="command-group-label"[^>]*>Files</)
    expect(html).toMatch(/data-slot="command-group-label"[^>]*>Settings</)
    expect(html.indexOf('>Files<')).toBeLessThan(html.indexOf('New file'))
    expect(options(html)[1]).toContain('aria-disabled="true"')
    expect(options(html)[0]).not.toContain('aria-disabled')
    expect(attrsOf(html, 'data-slot="command-separator"')['aria-hidden']).toBe('true')
  })

  it('shows a command shortcut to the eye and tells screen readers through aria-keyshortcuts', () => {
    const html = body(palette({ defaultOpen: true }))
    expect(options(html)[0]).toContain('aria-keyshortcuts="Control+N"')
    expect(attrsOf(html, 'data-slot="command-shortcut"')['aria-hidden']).toBe('true')
    expect(count(html, 'data-slot="command-shortcut"')).toBe(1)
  })

  it('keeps a polite live region for the empty state', () => {
    const empty = attrsOf(body(palette({ defaultOpen: true })), 'data-slot="command-empty"')
    expect(empty.role).toBe('status')
    expect(empty['aria-live']).toBe('polite')
  })

  it('puts its stylesheet in the head once: hidden commands stay hidden, 44 point rows, reduced motion, transparency and forced colours', () => {
    const html = page(palette({ defaultOpen: true }), palette())
    const css = head(html)
    const names = [...css.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-command-palette')).toHaveLength(1)
    expect(css).toContain('[data-slot=dialog-content][data-tobi=command-palette] [hidden]{display:none!important}')
    expect(css).toMatch(/\[data-slot=command-item\]\)\{min-height:44px/)
    expect(css).toMatch(/@media \(prefers-reduced-motion:reduce\)\{[^@]*\[data-tobi=command-palette\]\{transition:opacity [^}]*\}[^@]*scale:1;translate:0 0/)
    expect(css).toContain('@media (prefers-reduced-transparency:reduce){[data-slot=dialog-content][data-tobi=command-palette] [data-slot=command-input]{background:Canvas}}')
    expect(css).toMatch(/@media \(forced-colors:active\)\{[^@]*\[data-tobi=command-palette\][^{]*\{border:1px solid CanvasText\}/)
    expect(css).toMatch(/@media \(forced-colors:active\)\{[^@]*\[data-highlighted\]\{background:Highlight/)
  })
})
