// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { AvatarGroup } from '../../src/react/avatar-group'
import { attrsOf, body, count, failOnReactWarnings } from './helpers'

failOnReactWarnings()

const people = (n: number) => Array.from({ length: n }, (_, i) => h('span', { key: i, className: 'p' }, `P${i}`))

describe('AvatarGroup', () => {
  it('is a named group', () => {
    const a = attrsOf(body(h(AvatarGroup, { label: 'Editors' }, people(2))), 'data-tobi="avatar-group"')
    expect(a.role).toBe('group')
    expect(a['aria-label']).toBe('Editors')
  })

  it('shows at most max and counts the rest, in words for screen readers', () => {
    const html = body(h(AvatarGroup, { label: 'Team', max: 3 }, people(5)))
    expect(count(html, 'class="p"')).toBe(3)
    expect(html).toMatch(/aria-hidden="true"[^>]*>\+2</)
    expect(html).toContain('2 more')
  })

  it('counts from total when the list is longer than what was passed', () => {
    const html = body(h(AvatarGroup, { label: 'Team', max: 3, total: 12 }, people(3)))
    expect(html).toContain('>+9<')
    expect(html).toContain('9 more')
  })

  it('shows no count when everyone fits', () => {
    expect(body(h(AvatarGroup, { label: 'Team', max: 4 }, people(4)))).not.toContain('more')
  })

  it('sets one size for its faces and the count', () => {
    expect(attrsOf(body(h(AvatarGroup, { label: 'Team', size: 'lg' }, people(2))), 'data-tobi="avatar-group"')['data-size']).toBe('lg')
    expect(attrsOf(body(h(AvatarGroup, { label: 'Team', size: 52 }, people(2))), 'data-tobi="avatar-group"').style).toContain('--avatar-size:52px')
  })
})
