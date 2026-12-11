// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { IconButton } from '../../src/react/icon-button'
import { attrsOf, body, failOnReactWarnings, tagOf } from './helpers'

failOnReactWarnings()

const icon = h('svg', { id: 'i' })

describe('IconButton', () => {
  it('is a button named by its label, with the icon hidden', () => {
    const html = body(h(IconButton, { label: 'Share' }, icon))
    expect(tagOf(html, 'data-tobi="icon-button"')).toBe('button')
    const a = attrsOf(html, 'data-tobi="icon-button"')
    expect(a['aria-label']).toBe('Share')
    expect(a.type).toBe('button')
    expect(html).toMatch(/aria-hidden="true"[^>]*><svg id="i"/)
  })

  it('marks size, md by default', () => {
    expect(attrsOf(body(h(IconButton, { label: 'x' }, icon)), 'data-tobi="icon-button"')['data-size']).toBe('md')
    expect(attrsOf(body(h(IconButton, { label: 'x', size: 'sm' }, icon)), 'data-tobi="icon-button"')['data-size']).toBe('sm')
  })

  it('passes disabled to the button', () => {
    expect(attrsOf(body(h(IconButton, { label: 'x', disabled: true }, icon)), 'data-tobi="icon-button"')).toHaveProperty('disabled')
  })
})
