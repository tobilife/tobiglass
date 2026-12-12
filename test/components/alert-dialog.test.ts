// @vitest-environment node
import { createElement as h, type ReactElement } from 'react'
import { describe, expect, it } from 'vitest'

import { AlertDialog, AlertDialogAction, AlertDialogActions, type AlertDialogActionsProps, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from '../../src/react/alert-dialog'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const cancel = h(AlertDialogAction, { tone: 'cancel', value: 'cancel' }, 'Cancel')
const remove = h(AlertDialogAction, { tone: 'destructive', value: 'delete' }, 'Delete')
const save = h(AlertDialogAction, { value: 'save' }, 'Save')

const alert = (open: boolean, actions: ReactElement[] = [cancel, remove], props: Partial<AlertDialogActionsProps> = {}) =>
  h(
    AlertDialog,
    { defaultOpen: open },
    h(AlertDialogTrigger, { className: 't' }, 'Delete draft'),
    h(AlertDialogContent, { className: 'c' }, h(AlertDialogTitle, null, 'Delete this draft?'), h(AlertDialogDescription, null, 'You can’t undo this.'), h(AlertDialogActions, props, ...actions)),
  )

describe('AlertDialog', () => {
  it('renders only its trigger while closed, a button that opens a dialog', () => {
    const html = body(alert(false))
    expect(attrsOf(html, 'class="t"')).toMatchObject({ type: 'button', 'aria-haspopup': 'dialog' })
    expect(html).not.toContain('alertdialog')
    expect(html).not.toContain('Delete this draft?')
  })

  it('is a modal alertdialog named by its title, over a backdrop', () => {
    const html = body(alert(true))
    const a = attrsOf(html, 'data-slot="alert-dialog-content"')
    expect(a).toMatchObject({ role: 'alertdialog', 'aria-modal': 'true', 'data-tobi': 'alert-dialog', class: 'c' })
    const title = attrsOf(html, 'data-slot="alert-dialog-title"')
    expect(title.id).toBeTruthy()
    expect(a['aria-labelledby']).toBe(title.id)
    expect(html).toMatch(/<h2[^>]*data-slot="alert-dialog-title"[^>]*>Delete this draft\?<\/h2>/)
    expect(html).toMatch(/<p[^>]*data-slot="alert-dialog-description"[^>]*>You can’t undo this\.<\/p>/)
    expect(attrsOf(html, 'data-slot="alert-dialog-backdrop"')['data-tobi']).toBe('alert-dialog')
  })

  it('makes each answer a close button with its tone, and starts focus on cancel', () => {
    const html = body(alert(true, [save, remove, cancel]))
    expect(count(html, 'data-tobi="alert-dialog-action"')).toBe(3)
    const c = attrsOf(html, 'data-tone="cancel"')
    expect(c).toMatchObject({ type: 'button', 'data-slot': 'alert-dialog-close', 'data-tobi': 'alert-dialog-action' })
    expect(c).toHaveProperty('data-autofocus')
    expect(attrsOf(html, 'data-tone="destructive"')).not.toHaveProperty('data-autofocus')
    expect(attrsOf(html, 'data-tone="default"')).not.toHaveProperty('data-autofocus')
    expect(html).toMatch(/data-tone="default"[^>]*>Save</)
  })

  it('puts two answers side by side and stacks one or three, unless told', () => {
    expect(attrsOf(body(alert(true)), 'data-tobi="alert-dialog-actions"')).not.toHaveProperty('data-stacked')
    expect(attrsOf(body(alert(true, [cancel, remove, save])), 'data-tobi="alert-dialog-actions"')).toHaveProperty('data-stacked')
    expect(attrsOf(body(alert(true, [cancel])), 'data-tobi="alert-dialog-actions"')).toHaveProperty('data-stacked')
    expect(attrsOf(body(alert(true, [cancel, remove], { stacked: true })), 'data-tobi="alert-dialog-actions"')).toHaveProperty('data-stacked')
    expect(attrsOf(body(alert(true, [cancel, remove, save], { stacked: false })), 'data-tobi="alert-dialog-actions"')).not.toHaveProperty('data-stacked')
  })

  it('puts its stylesheet in the head once, with reduced motion, reduced transparency and forced colours rules, and 44pt answers', () => {
    const html = page(alert(true), alert(true))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-alert-dialog')).toHaveLength(1)
    expect(html.slice(html.indexOf('</head>'))).not.toContain('[data-tobi=alert-dialog-action]{')
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^@]*\[data-slot=alert-dialog-content\]\[data-tobi=alert-dialog\]\{transition:opacity/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-slot=alert-dialog-content\]\[data-tobi=alert-dialog\]\{background-color:Canvas\}/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*\[data-tobi=alert-dialog-action\]\{border:1px solid ButtonText\}/)
    expect(head).toMatch(/\[data-tobi=alert-dialog-action\]\{[^}]*min-height:48px/)
  })
})
