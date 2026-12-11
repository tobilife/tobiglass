// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Banner } from '../../src/react/banner'
import { attrsOf, body, failOnReactWarnings } from './helpers'

failOnReactWarnings()

describe('Banner', () => {
  it('is a named region, "Announcement" unless given a label', () => {
    const a = attrsOf(body(h(Banner, null, 'New plans are live.')), 'data-tobi="banner"')
    expect(a['aria-label']).toBe('Announcement')
    expect(body(h(Banner, null, 'x'))).toMatch(/^<section/)
    expect(attrsOf(body(h(Banner, { label: 'Maintenance' }, 'x')), 'data-tobi="banner"')['aria-label']).toBe('Maintenance')
  })

  it('marks tone and stickiness', () => {
    const a = attrsOf(body(h(Banner, { tone: 'warning', sticky: true }, 'x')), 'data-tobi="banner"')
    expect(a['data-tone']).toBe('warning')
    expect(a).toHaveProperty('data-sticky')
    expect(attrsOf(body(h(Banner, null, 'x')), 'data-tobi="banner"')).not.toHaveProperty('data-sticky')
  })

  it('has a named dismiss button only when it can be dismissed', () => {
    expect(body(h(Banner, null, 'x'))).not.toContain('<button')
    expect(attrsOf(body(h(Banner, { onDismiss: () => {} }, 'x')), 'data-tobi="banner-dismiss"')).toMatchObject({ type: 'button', 'aria-label': 'Dismiss' })
  })

  it('draws a hidden tone icon unless icon is false', () => {
    expect(attrsOf(body(h(Banner, { tone: 'success' }, 'x')), 'data-tobi="banner-icon"')['aria-hidden']).toBe('true')
    expect(body(h(Banner, { icon: false }, 'x'))).not.toContain('banner-icon')
  })
})
