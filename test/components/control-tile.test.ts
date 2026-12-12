// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { ControlGroup, ControlTile } from '../../src/react/control-tile'
import { attrsOf, body, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const icon = h('svg', { viewBox: '0 0 24 24', className: 'i' })

describe('ControlTile', () => {
  it('is a toggle button named by its label and described by its detail', () => {
    const html = body(h(ControlTile, { label: 'Wi-Fi', detail: 'Home', icon, className: 'wifi', defaultPressed: true }))
    expect(tagOf(html, 'class="wifi"')).toBe('button')
    const a = attrsOf(html, 'class="wifi"')
    expect(a).toMatchObject({ type: 'button', 'aria-pressed': 'true', 'data-pressed': '', 'data-tobi': 'control-tile' })
    expect(html).toMatch(/data-slot="control-label"[^>]*>Wi-Fi</)
    // 이름은 이름표만: 상태는 이름에 섞이지 않고 설명으로만 읽힌다
    expect(a['aria-labelledby']).toBe(attrsOf(html, 'data-slot="control-label"').id)
    const detail = attrsOf(html, 'data-slot="control-detail"')
    expect(a['aria-describedby']).toBe(detail.id)
    expect(html).toMatch(/data-slot="control-icon"[^>]*aria-hidden="true"[^>]*><svg/)
  })

  it('starts off, and has no description without a detail', () => {
    const a = attrsOf(body(h(ControlTile, { label: 'Focus', icon, className: 'f' })), 'class="f"')
    expect(a['aria-pressed']).toBe('false')
    expect(a).not.toHaveProperty('aria-describedby')
  })

  it('comes in a compact size that keeps the label for screen readers', () => {
    const html = body(h(ControlTile, { label: 'Airplane mode', icon, size: 'compact', className: 'c' }))
    expect(attrsOf(html, 'class="c"')['data-size']).toBe('compact')
    expect(html).toMatch(/data-slot="control-label"[^>]*>Airplane mode</)
  })

  it('groups tiles in a named glass panel', () => {
    const html = body(h(ControlGroup, { label: 'Connectivity', className: 'g' }, h(ControlTile, { label: 'Bluetooth', icon })))
    expect(attrsOf(html, 'class="g"')).toMatchObject({ role: 'group', 'aria-label': 'Connectivity', 'data-tobi': 'control-group' })
  })

  it('ships styles for reduced motion, reduced transparency and forced colours, with 44pt tiles', () => {
    const html = page(h(ControlTile, { label: 'Wi-Fi', icon }))
    const css = html.match(/<style[^>]*href="(?:[^"]* )?tobiglass-control-tile(?: [^"]*)?"[^>]*>([\s\S]*?)<\/style>/)?.[1] ?? ''
    expect(css).toContain('@media (prefers-reduced-motion:reduce)')
    expect(css).toContain('@media (prefers-reduced-transparency:reduce)')
    expect(css).toContain('@media (forced-colors:active)')
    expect(css).toContain('min-height:44px')
  })
})
