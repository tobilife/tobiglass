// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { EmptyState, EmptyStateActions, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from '../../src/react/empty-state'
import { attrsOf, body, failOnReactWarnings, tagOf } from './helpers'

failOnReactWarnings()

describe('EmptyState', () => {
  it('renders icon, heading, description and actions', () => {
    const html = body(h(EmptyState, null, h(EmptyStateIcon, null, h('svg')), h(EmptyStateTitle, null, 'No messages'), h(EmptyStateDescription, null, 'New mail shows up here.'), h(EmptyStateActions, null, h('button', { type: 'button' }, 'Compose'))))
    expect(attrsOf(html, 'data-tobi="empty-state-icon"')['aria-hidden']).toBe('true')
    expect(tagOf(html, 'data-tobi="empty-state-title"')).toBe('h3')
    expect(tagOf(html, 'data-tobi="empty-state-description"')).toBe('p')
    expect(html).toContain('data-tobi="empty-state-actions"')
  })

  it('takes a heading level to fit the page outline', () => {
    expect(tagOf(body(h(EmptyStateTitle, { level: 2 }, 'x')), 'data-tobi="empty-state-title"')).toBe('h2')
    expect(tagOf(body(h(EmptyStateTitle, { level: 4 }, 'x')), 'data-tobi="empty-state-title"')).toBe('h4')
  })
})
