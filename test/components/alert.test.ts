// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Alert, AlertActions, AlertDescription, AlertTitle } from '../../src/react/alert'
import { attrsOf, body, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

describe('Alert', () => {
  it('urgent tones interrupt as an alert, calm tones speak politely as a status', () => {
    expect(attrsOf(body(h(Alert, { tone: 'danger' }, 'x')), 'data-tobi="alert"').role).toBe('alert')
    expect(attrsOf(body(h(Alert, { tone: 'warning' }, 'x')), 'data-tobi="alert"').role).toBe('alert')
    expect(attrsOf(body(h(Alert, { tone: 'success' }, 'x')), 'data-tobi="alert"').role).toBe('status')
    expect(attrsOf(body(h(Alert, null, 'x')), 'data-tobi="alert"').role).toBe('status')
  })

  it('live={false} keeps a note out of the live regions', () => {
    expect(attrsOf(body(h(Alert, { tone: 'danger', live: false }, 'x')), 'data-tobi="alert"').role).toBe('note')
  })

  it('marks its tone, defaulting to info', () => {
    expect(attrsOf(body(h(Alert, null, 'x')), 'data-tobi="alert"')['data-tone']).toBe('info')
    expect(attrsOf(body(h(Alert, { tone: 'success' }, 'x')), 'data-tobi="alert"')['data-tone']).toBe('success')
  })

  it('draws a hidden tone icon unless icon is false, and takes a custom one', () => {
    const html = body(h(Alert, { tone: 'warning' }, 'x'))
    expect(attrsOf(html, 'data-tobi="alert-icon"')['aria-hidden']).toBe('true')
    expect(html).toContain('<svg')
    expect(body(h(Alert, { icon: false }, 'x'))).not.toContain('data-tobi="alert-icon"')
    expect(body(h(Alert, { icon: h('b', { id: 'mine' }) }, 'x'))).toContain('<b id="mine"></b>')
  })

  it('has a named dismiss button only when it can be dismissed', () => {
    expect(body(h(Alert, null, 'x'))).not.toContain('<button')
    const html = body(h(Alert, { onDismiss: () => {} }, 'x'))
    expect(attrsOf(html, 'data-tobi="alert-dismiss"')).toMatchObject({ type: 'button', 'aria-label': 'Dismiss' })
    expect(attrsOf(body(h(Alert, { onDismiss: () => {}, dismissLabel: 'Close notice' }, 'x')), 'data-tobi="alert-dismiss"')['aria-label']).toBe('Close notice')
  })

  it('renders title, description and actions as its parts, and passes props through', () => {
    const html = body(h(Alert, { id: 'a', className: 'c' }, h(AlertTitle, null, 'Saved'), h(AlertDescription, null, 'All good.'), h(AlertActions, null, h('button', { type: 'button' }, 'Undo'))))
    expect(attrsOf(html, 'data-tobi="alert"')).toMatchObject({ id: 'a', class: 'c' })
    expect(html).toMatch(/data-tobi="alert-title"[^>]*>Saved</)
    expect(html).toMatch(/data-tobi="alert-description"[^>]*>All good\.</)
    expect(html).toContain('data-tobi="alert-actions"')
  })

  it('puts its stylesheet in the head once, with reduced motion and forced colours rules', () => {
    const html = page(h(Alert, null, 'a'), h(Alert, null, 'b'))
    // React 19는 같은 precedence의 스타일을 <style data-href="a b"> 하나로 합친다
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-alert')).toHaveLength(1)
    expect(html.slice(html.indexOf('</head>'))).not.toContain('[data-tobi=alert]')
    expect(html).toContain('forced-colors:active')
    expect(html).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*\[data-tobi=alert-dismiss\][^{]*\{[^}]*transition:none/)
  })

  it('turns its tinted surface solid for reduced transparency', () => {
    expect(page(h(Alert, null, 'a'))).toMatch(/prefers-reduced-transparency:reduce\)\{[^}]*\[data-tobi=alert\]/)
  })
})
