// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Window, type WindowProps } from '../../src/react/window'
import { attrsOf, body, count, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const noop = () => {}
const win = (props: Partial<WindowProps> = {}) => h(Window, { title: 'Notes', className: 'w', ...props }, h('p', { className: 'content' }, 'Hello'))

describe('Window', () => {
  it('is a region named by its title heading, with the content in its body', () => {
    const html = body(win())
    expect(tagOf(html, 'data-tobi="window"')).toBe('section')
    const root = attrsOf(html, 'data-tobi="window"')
    const title = attrsOf(html, 'data-tobi="window-title"')
    expect(tagOf(html, 'data-tobi="window-title"')).toBe('h2')
    expect(root['aria-labelledby']).toBe(title.id)
    expect(title.id).toBeTruthy()
    expect(html).toMatch(/data-tobi="window-body"[^>]*>\s*<p class="content">Hello<\/p>/)
  })

  it('takes another heading level for the title', () => {
    expect(tagOf(body(win({ titleAs: 'h3' })), 'data-tobi="window-title"')).toBe('h3')
  })

  it('draws only the window buttons it was given handlers for, as named buttons', () => {
    expect(count(body(win()), 'data-tobi="window-controls"')).toBe(0)
    const html = body(win({ onClose: noop, onZoom: noop }))
    expect(attrsOf(html, 'data-tobi="window-controls"')).toMatchObject({ role: 'group', 'aria-label': 'Window' })
    expect(attrsOf(html, 'data-control="close"')).toMatchObject({ type: 'button', 'aria-label': 'Close' })
    expect(attrsOf(html, 'data-control="zoom"')).toMatchObject({ type: 'button', 'aria-label': 'Zoom' })
    expect(count(html, 'data-control="minimize"')).toBe(0)
  })

  it('names the buttons in another language', () => {
    const html = body(win({ onClose: noop, onMinimize: noop, labels: { close: 'Schließen', minimize: 'Ablegen', controls: 'Fenster' } }))
    expect(attrsOf(html, 'data-control="close"')['aria-label']).toBe('Schließen')
    expect(attrsOf(html, 'data-control="minimize"')['aria-label']).toBe('Ablegen')
    expect(attrsOf(html, 'data-tobi="window-controls"')['aria-label']).toBe('Fenster')
  })

  it('puts a toolbar in the title bar', () => {
    const html = body(win({ toolbar: h('button', { type: 'button', className: 'tb' }, 'Share') }))
    expect(html).toMatch(/data-tobi="window-bar"[\s\S]*class="tb"/)
  })

  it('is not movable by default, and a movable window gets a focusable, named grip with a hint', () => {
    expect(attrsOf(body(win()), 'data-tobi="window-bar"')).not.toHaveProperty('tabindex')
    const html = body(win({ movable: true, defaultPosition: { x: 40, y: 24 } }))
    const bar = attrsOf(html, 'data-tobi="window-bar"')
    expect(bar.tabindex).toBe('0')
    expect(bar.role).toBe('group')
    expect(bar['aria-roledescription']).toBe('movable title bar')
    expect(bar['aria-label']).toBe('Move window')
    const hint = attrsOf(html, `id="${bar['aria-describedby']}"`)
    expect(hint['data-tobi']).toBe('window-hint')
    expect(html).toContain('Arrow keys move the window. Hold Shift to move it further.')
    expect(attrsOf(html, 'data-tobi="window"').style).toContain('translate:40px 24px')
    expect(attrsOf(html, 'data-tobi="window"')['data-movable']).toBe('')
  })

  it('follows a controlled position', () => {
    expect(attrsOf(body(win({ movable: true, position: { x: -8, y: 120 } })), 'data-tobi="window"').style).toContain('translate:-8px 120px')
  })

  it('ships styles for reduced motion, reduced transparency and forced colours, and 24px window buttons', () => {
    const html = page(win({ onClose: noop }))
    const css = html.match(/<style[^>]*href="(?:[^"]* )?tobiglass-window(?: [^"]*)?"[^>]*>([\s\S]*?)<\/style>/)?.[1] ?? ''
    expect(css).toContain('@media (prefers-reduced-motion:reduce)')
    expect(css).toContain('@media (prefers-reduced-transparency:reduce)')
    expect(css).toContain('@media (forced-colors:active)')
    expect(css).toContain('width:24px;height:24px')
  })
})
