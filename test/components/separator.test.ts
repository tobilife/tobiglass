// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Separator } from '../../src/react/separator'
import { attrsOf, body, count, failOnReactWarnings } from './helpers'

failOnReactWarnings()

describe('Separator', () => {
  it('is a horizontal separator by default', () => {
    const a = attrsOf(body(h(Separator)), 'data-tobi="separator"')
    expect(a.role).toBe('separator')
    expect(a['aria-orientation']).toBe('horizontal')
  })

  it('can stand upright', () => {
    expect(attrsOf(body(h(Separator, { orientation: 'vertical' })), 'data-tobi="separator"')['aria-orientation']).toBe('vertical')
  })

  it('a decorative one is hidden from assistive technology', () => {
    const a = attrsOf(body(h(Separator, { decorative: true })), 'data-tobi="separator"')
    expect(a.role).toBe('none')
    expect(a).not.toHaveProperty('aria-orientation')
  })

  it('with words, draws a line on each side and lets the words be read', () => {
    const html = body(h(Separator, null, 'or'))
    expect(html).toContain('>or<')
    expect(count(html, 'role="none"')).toBe(2)
    expect(attrsOf(html, 'data-tobi="separator-label"')).not.toHaveProperty('aria-hidden')
  })

  it('with words, keeps the props it was given', () => {
    const html = body(h(Separator, { id: 's', className: 'x', 'data-test': 'one', orientation: 'vertical', style: () => ({ color: 'red' }) } as never, 'or'))
    const a = attrsOf(html, 'data-tobi="separator-labelled"')
    expect(a.id).toBe('s')
    expect(a.class).toBe('x')
    expect(a['data-test']).toBe('one')
    expect(a['data-orientation']).toBe('vertical')
    expect(a.style).toContain('color:red')
  })
})
