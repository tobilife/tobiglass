// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { BottomSheet, BottomSheetClose, BottomSheetContent, type BottomSheetContentProps, BottomSheetDescription, type BottomSheetProps, BottomSheetTitle, BottomSheetTrigger } from '../../src/react/bottom-sheet'
import { attrsOf, body, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const sheet = (props: Partial<BottomSheetProps> = {}, content: Partial<BottomSheetContentProps> = {}) =>
  h(
    BottomSheet,
    { defaultOpen: true, ...props },
    h(BottomSheetTrigger, { className: 't' }, 'Directions'),
    h(BottomSheetContent, { className: 'c', ...content }, h(BottomSheetTitle, null, 'Directions'), h(BottomSheetDescription, null, 'Drag up to see every step.'), h(BottomSheetClose, { className: 'done' }, 'Done')),
  )
const content = (html: string) => attrsOf(html, 'data-slot="drawer-content"')

describe('BottomSheet', () => {
  it('renders only its trigger while closed', () => {
    const html = body(sheet({ defaultOpen: false }))
    expect(attrsOf(html, 'class="t"')).toMatchObject({ type: 'button', 'aria-haspopup': 'dialog' })
    expect(html).not.toContain('role="dialog"')
  })

  it('is a modal dialog named by its title, from the bottom edge', () => {
    const html = body(sheet())
    const a = content(html)
    expect(a).toMatchObject({ role: 'dialog', 'aria-modal': 'true', 'data-tobi': 'bottom-sheet', 'data-side': 'bottom', class: 'c' })
    expect(a['aria-labelledby']).toBe(attrsOf(html, 'data-slot="drawer-title"').id)
    expect(attrsOf(html, 'data-slot="drawer-backdrop"')['data-tobi']).toBe('bottom-sheet')
  })

  it('opens at its first detent, medium (half the screen) by default', () => {
    expect(content(body(sheet()))['data-snap-point']).toBe('0.5')
    expect(content(body(sheet({ defaultDetent: 'large' })))['data-snap-point']).toBe('content')
    expect(content(body(sheet({ detents: [0.25, 'large'] })))['data-snap-point']).toBe('0.25')
    expect(content(body(sheet({ detent: 'large' })))['data-snap-point']).toBe('content')
  })

  it('stays beside the page at or below undimmedUntil, and is modal above it', () => {
    const below = content(body(sheet({ undimmedUntil: 'medium' })))
    expect(below).not.toHaveProperty('aria-modal')
    expect(below).toHaveProperty('data-interactive')
    const above = content(body(sheet({ undimmedUntil: 'medium', defaultDetent: 'large' })))
    expect(above['aria-modal']).toBe('true')
    expect(above).not.toHaveProperty('data-interactive')
  })

  it('starts with a named grab handle that controls the sheet, which can be renamed or left out', () => {
    const html = body(sheet())
    const grip = attrsOf(html, 'data-slot="drawer-handle"')
    expect(grip).toMatchObject({ type: 'button', 'aria-label': 'Resize', 'aria-controls': content(html).id, 'data-snap-point': '0.5' })
    expect(html.indexOf('data-slot="drawer-handle"')).toBeLessThan(html.indexOf('data-slot="drawer-title"'))
    expect(attrsOf(body(sheet({}, { handle: 'Change height' })), 'data-slot="drawer-handle"')['aria-label']).toBe('Change height')
    expect(body(sheet({}, { handle: false }))).not.toContain('drawer-handle')
  })

  it('ends with a named close button holding a hidden icon, which can be renamed or left out', () => {
    const html = body(sheet())
    expect(attrsOf(html, 'data-tobi="bottom-sheet-close"')).toMatchObject({ type: 'button', 'aria-label': 'Close', 'data-slot': 'drawer-close' })
    expect(html).toMatch(/data-tobi="bottom-sheet-close"[^>]*><svg[^>]*aria-hidden="true"/)
    expect(html.indexOf('data-tobi="bottom-sheet-close"')).toBeGreaterThan(html.indexOf('class="done"'))
    expect(attrsOf(body(sheet({}, { closeLabel: 'Close directions' })), 'data-tobi="bottom-sheet-close"')['aria-label']).toBe('Close directions')
    expect(body(sheet({}, { closeLabel: false }))).not.toContain('bottom-sheet-close')
  })

  it('puts its stylesheet in the head once, with reduced motion, reduced transparency and forced colours rules', () => {
    const html = page(sheet(), sheet())
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-bottom-sheet')).toHaveLength(1)
    expect(head).toMatch(/\[data-tobi=bottom-sheet-close\]\{[^}]*width:44px;height:44px/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{\[data-tobi=bottom-sheet-close\]\{transition:none\}/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-slot=drawer-content\]\[data-tobi=bottom-sheet\]\{background-color:Canvas\}/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*\[data-slot=drawer-handle\]\{forced-color-adjust:none;background:CanvasText\}/)
  })
})
