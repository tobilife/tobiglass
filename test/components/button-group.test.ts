// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { ButtonGroup } from '../../src/react/button-group'
import { attrsOf, body, failOnReactWarnings } from './helpers'

failOnReactWarnings()

describe('ButtonGroup', () => {
  it('is a named group of its buttons', () => {
    const html = body(h(ButtonGroup, { label: 'Text alignment' }, h('button', { type: 'button' }, 'Left'), h('button', { type: 'button' }, 'Right')))
    const a = attrsOf(html, 'data-tobi="button-group"')
    expect(a.role).toBe('group')
    expect(a['aria-label']).toBe('Text alignment')
    expect(html).toContain('>Left</button><button type="button">Right</button>')
  })

  it('marks its orientation, horizontal by default', () => {
    expect(attrsOf(body(h(ButtonGroup, { label: 'x' })), 'data-tobi="button-group"')['data-orientation']).toBe('horizontal')
    expect(attrsOf(body(h(ButtonGroup, { label: 'x', orientation: 'vertical' })), 'data-tobi="button-group"')['data-orientation']).toBe('vertical')
  })
})
