// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Dock, DockItem, type DockProps, DockSeparator } from '../../src/react/dock'
import { attrsOf, body, count, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const icon = h('svg', { viewBox: '0 0 24 24' })
const dock = (props: Partial<DockProps> = {}) =>
  h(
    Dock,
    { label: 'Apps', ...props },
    h(DockItem, { label: 'Mail', className: 'd-mail', badge: 3, running: true }, icon),
    h(DockItem, { label: 'Notes', className: 'd-notes' }, icon),
    h(DockSeparator, { className: 'd-sep' }),
    h(DockItem, { label: 'Trash', className: 'd-trash', disabled: true }, icon),
  )

describe('Dock', () => {
  it('is a named toolbar of buttons with one tab stop', () => {
    const html = body(dock())
    expect(attrsOf(html, 'data-tobi="dock"')).toMatchObject({ role: 'toolbar', 'aria-label': 'Apps', 'aria-orientation': 'horizontal' })
    expect(tagOf(html, 'class="d-mail"')).toBe('button')
    expect(count(html, 'tabindex="0"')).toBe(1)
    expect(attrsOf(html, 'class="d-mail"').tabindex).toBe('0')
    expect(attrsOf(html, 'class="d-notes"').tabindex).toBe('-1')
  })

  it('names each item by its label, with its state and badge after it', () => {
    const html = body(dock())
    expect(attrsOf(html, 'class="d-mail"')['aria-label']).toBe('Mail, open, 3')
    expect(attrsOf(html, 'class="d-notes"')['aria-label']).toBe('Notes')
    expect(attrsOf(html, 'class="d-mail"')['data-running']).toBe('')
    expect(attrsOf(html, 'data-slot="dock-badge"')['aria-hidden']).toBe('true')
    expect(html).toMatch(/data-slot="dock-label"[^>]*>Mail</)
  })

  it('reads the badge and running state in another language', () => {
    const html = body(h(Dock, { label: 'Apps' }, h(DockItem, { label: 'Post', className: 'x', running: true, badge: 2, runningLabel: 'geöffnet', badgeLabel: '2 neu' }, icon)))
    expect(attrsOf(html, 'class="x"')['aria-label']).toBe('Post, geöffnet, 2 neu')
  })

  it('shows no badge for 0', () => {
    const html = body(h(Dock, { label: 'Apps' }, h(DockItem, { label: 'Mail', className: 'z', badge: 0 }, icon)))
    expect(attrsOf(html, 'class="z"')['aria-label']).toBe('Mail')
    expect(html).not.toContain('data-slot="dock-badge"')
  })

  it('keeps a disabled item reachable with aria-disabled', () => {
    const a = attrsOf(body(dock()), 'class="d-trash"')
    expect(a['aria-disabled']).toBe('true')
    expect(a).not.toHaveProperty('disabled')
  })

  it('stands on its side when vertical, and separates groups', () => {
    const html = body(dock({ orientation: 'vertical' }))
    expect(attrsOf(html, 'data-tobi="dock"')['aria-orientation']).toBe('vertical')
    expect(attrsOf(html, 'class="d-sep"')).toMatchObject({ role: 'separator', 'aria-orientation': 'horizontal' })
  })

  it('magnifies by default and not when asked', () => {
    expect(attrsOf(body(dock()), 'data-tobi="dock"')['data-magnify']).toBe('')
    expect(attrsOf(body(dock({ magnify: false })), 'data-tobi="dock"')).not.toHaveProperty('data-magnify')
  })

  it('ships styles for reduced motion, reduced transparency and forced colours, with 44pt items', () => {
    const html = page(dock())
    const css = html.match(/<style[^>]*href="(?:[^"]* )?tobiglass-dock(?: [^"]*)?"[^>]*>([\s\S]*?)<\/style>/)?.[1] ?? ''
    expect(css).toContain('@media (prefers-reduced-motion:reduce)')
    expect(css).toContain('@media (prefers-reduced-transparency:reduce)')
    expect(css).toContain('@media (forced-colors:active)')
    expect(css).toContain('min-width:44px')
  })
})
