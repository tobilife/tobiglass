// @vitest-environment node
import { createElement as h, type ReactElement } from 'react'
import { describe, expect, it } from 'vitest'

import { ActionSheet, ActionSheetAction, ActionSheetCancel, ActionSheetContent, ActionSheetDescription, ActionSheetTitle, ActionSheetTrigger } from '../../src/react/action-sheet'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const sheet = (open: boolean, cancel: ReactElement = h(ActionSheetCancel, null)) =>
  h(
    ActionSheet,
    { defaultOpen: open },
    h(ActionSheetTrigger, { className: 't' }, 'Photo options'),
    h(
      ActionSheetContent,
      { className: 'c' },
      h(ActionSheetTitle, null, 'Edit photo'),
      h(ActionSheetDescription, null, 'Choose what to do with this photo.'),
      h(ActionSheetAction, { value: 'share' }, 'Share'),
      h(ActionSheetAction, { value: 'delete', destructive: true }, 'Delete photo'),
      cancel,
    ),
  )

describe('ActionSheet', () => {
  it('renders only its trigger while closed', () => {
    const html = body(sheet(false))
    expect(attrsOf(html, 'class="t"')).toMatchObject({ type: 'button', 'aria-haspopup': 'dialog' })
    expect(html).not.toContain('role="dialog"')
    expect(html).not.toContain('Delete photo')
  })

  it('is a modal dialog named by its title', () => {
    const html = body(sheet(true))
    const a = attrsOf(html, 'data-slot="dialog-content"')
    expect(a).toMatchObject({ role: 'dialog', 'aria-modal': 'true', 'data-tobi': 'action-sheet', class: 'c' })
    expect(a['aria-labelledby']).toBe(attrsOf(html, 'data-slot="dialog-title"').id)
    expect(attrsOf(html, 'data-slot="dialog-backdrop"')['data-tobi']).toBe('action-sheet')
  })

  it('puts the title and actions in one group and Cancel in a group of its own, last', () => {
    const html = body(sheet(true))
    const group = html.indexOf('data-tobi="action-sheet-group"')
    const apart = html.indexOf('data-tobi="action-sheet-cancel-group"')
    const cancel = html.indexOf('data-tobi="action-sheet-cancel"')
    expect(group).toBeGreaterThan(-1)
    expect(html.indexOf('Edit photo')).toBeGreaterThan(group)
    expect(html.indexOf('Delete photo')).toBeGreaterThan(group)
    expect(apart).toBeGreaterThan(html.indexOf('Delete photo'))
    expect(cancel).toBeGreaterThan(apart)
    expect(count(html, 'data-tobi="action-sheet-cancel"')).toBe(1)
    expect(count(html, 'data-tobi="action-sheet-group"')).toBe(1)
  })

  it('leaves out the Cancel group when there is no Cancel', () => {
    const html = body(sheet(true, h('span', null)))
    expect(html).toContain('data-tobi="action-sheet-group"')
    expect(html).not.toContain('action-sheet-cancel')
  })

  it('makes each action a close button, marks the destructive one, and starts focus on Cancel', () => {
    const html = body(sheet(true))
    expect(count(html, 'data-tobi="action-sheet-action"')).toBe(2)
    expect(attrsOf(html, 'data-tobi="action-sheet-action"')).toMatchObject({ type: 'button', 'data-slot': 'dialog-close' })
    expect(attrsOf(html, 'data-tobi="action-sheet-action"')).not.toHaveProperty('data-destructive')
    expect(html).toMatch(/data-destructive=""[^>]*>Delete photo</)
    const c = attrsOf(html, 'data-tobi="action-sheet-cancel"')
    expect(c).toMatchObject({ type: 'button', 'data-slot': 'dialog-close' })
    expect(c).toHaveProperty('data-autofocus')
    expect(html).toMatch(/data-tobi="action-sheet-cancel"[^>]*>Cancel</)
    expect(body(sheet(true, h(ActionSheetCancel, null, 'Not now')))).toMatch(/data-tobi="action-sheet-cancel"[^>]*>Not now</)
  })

  it('puts its stylesheet in the head once, with 44pt rows, reduced motion, reduced transparency and forced colours rules', () => {
    const html = page(sheet(true), sheet(true))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-action-sheet')).toHaveLength(1)
    expect(head).toMatch(/min-height:56px/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{\[data-slot=dialog-content\]\[data-tobi=action-sheet\]\{transition:opacity[^}]*\}[^}]*\{translate:none\}/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=action-sheet-group\],\[data-tobi=action-sheet-cancel-group\]\{background-color:Canvas\}/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*\[data-tobi=action-sheet-action\]\{border-top:1px solid CanvasText\}/)
  })
})
