// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Sheet, SheetClose, SheetContent, type SheetContentProps, SheetDescription, SheetFooter, type SheetProps, SheetTitle, SheetTrigger } from '../../src/react/sheet'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const sheet = (props: Partial<SheetProps> = {}, content: Partial<SheetContentProps> = {}) =>
  h(
    Sheet,
    { defaultOpen: true, ...props },
    h(SheetTrigger, { className: 't' }, 'Inspector'),
    h(SheetContent, { className: 'c', ...content }, h(SheetTitle, null, 'Layer'), h(SheetDescription, null, 'Details about the selected layer.'), h(SheetFooter, null, h(SheetClose, { className: 'done' }, 'Done'))),
  )

describe('Sheet', () => {
  it('renders only its trigger while closed', () => {
    const html = body(sheet({ defaultOpen: false }))
    expect(attrsOf(html, 'class="t"')).toMatchObject({ type: 'button', 'aria-haspopup': 'dialog' })
    expect(html).not.toContain('role="dialog"')
  })

  it('is a modal dialog named by its title, in a viewport', () => {
    const html = body(sheet())
    const a = attrsOf(html, 'data-slot="drawer-content"')
    expect(a).toMatchObject({ role: 'dialog', 'aria-modal': 'true', 'data-tobi': 'sheet', class: 'c' })
    expect(a['aria-labelledby']).toBe(attrsOf(html, 'data-slot="drawer-title"').id)
    expect(html.indexOf('data-slot="drawer-viewport"')).toBeGreaterThan(-1)
    expect(html.indexOf('data-slot="drawer-viewport"')).toBeLessThan(html.indexOf('data-slot="drawer-content"'))
    expect(attrsOf(html, 'data-slot="drawer-backdrop"')['data-tobi']).toBe('sheet')
  })

  it('comes from the inline end by default and from the start when asked, as their left-to-right edges until the client reads the direction', () => {
    expect(attrsOf(body(sheet()), 'data-slot="drawer-content"')['data-side']).toBe('right')
    expect(attrsOf(body(sheet({ side: 'start' })), 'data-slot="drawer-content"')['data-side']).toBe('left')
  })

  it('has no grab handle', () => {
    expect(body(sheet())).not.toContain('drawer-handle')
  })

  it('ends with a named close button holding a hidden icon, which can be renamed or left out', () => {
    const html = body(sheet())
    const close = attrsOf(html, 'data-tobi="sheet-close"')
    expect(close).toMatchObject({ type: 'button', 'aria-label': 'Close', 'data-slot': 'drawer-close' })
    expect(html).toMatch(/data-tobi="sheet-close"[^>]*><svg[^>]*aria-hidden="true"/)
    expect(html.indexOf('data-tobi="sheet-close"')).toBeGreaterThan(html.indexOf('class="done"'))
    expect(attrsOf(body(sheet({}, { closeLabel: 'Close inspector' })), 'data-tobi="sheet-close"')['aria-label']).toBe('Close inspector')
    expect(body(sheet({}, { closeLabel: false }))).not.toContain('sheet-close')
  })

  it('renders its footer, and its own close parts', () => {
    const html = body(sheet())
    expect(html).toContain('data-tobi="sheet-footer"')
    expect(attrsOf(html, 'class="done"')).toMatchObject({ type: 'button', 'data-slot': 'drawer-close' })
    expect(count(html, 'data-slot="drawer-close"')).toBe(2)
  })

  it('puts its stylesheet in the head once, with reduced motion, reduced transparency and forced colours rules', () => {
    const html = page(sheet(), sheet())
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-sheet')).toHaveLength(1)
    expect(head).toMatch(/\[data-tobi=sheet-close\]\{[^}]*width:44px;height:44px/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{\[data-tobi=sheet-close\]\{transition:none\}/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-slot=drawer-content\]\[data-tobi=sheet\]\{background-color:Canvas\}/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*\[data-tobi=sheet-close\]\{border:1px solid ButtonText\}/)
  })
})
