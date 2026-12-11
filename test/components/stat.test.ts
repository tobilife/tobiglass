// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Stat, StatDelta, StatHelp, StatLabel, StatValue } from '../../src/react/stat'
import { attrsOf, body, failOnReactWarnings } from './helpers'

failOnReactWarnings()

describe('Stat', () => {
  it('is a description list: the label is the term, value and change are its details', () => {
    const html = body(h(Stat, null, h(StatLabel, null, 'Revenue'), h(StatValue, null, '$12,400'), h(StatDelta, { trend: 'up' }, '8%'), h(StatHelp, null, 'vs last week')))
    expect(html).toMatch(/^<dl[^>]*><dt[^>]*>Revenue<\/dt><dd[^>]*>\$12,400<\/dd><dd[^>]*>.*8%.*<\/dd><dd[^>]*>vs last week<\/dd><\/dl>$/)
  })

  it('says the direction in words and hides the arrow', () => {
    expect(body(h(StatDelta, { trend: 'up' }, '8%'))).toContain('Up ')
    expect(body(h(StatDelta, { trend: 'down' }, '2%'))).toContain('Down ')
    expect(body(h(StatDelta, { trend: 'flat' }, '0%'))).toContain('No change ')
    expect(attrsOf(body(h(StatDelta, { trend: 'up' }, '8%')), 'data-tobi="stat-arrow"')['aria-hidden']).toBe('true')
    expect(body(h(StatDelta, { trend: 'up', trendLabel: 'Increased by' }, '8%'))).toContain('Increased by ')
  })

  it('colours by whether the change is good: up is good unless said otherwise', () => {
    expect(attrsOf(body(h(StatDelta, { trend: 'up' }, 'x')), 'data-tobi="stat-delta"')['data-intent']).toBe('positive')
    expect(attrsOf(body(h(StatDelta, { trend: 'down' }, 'x')), 'data-tobi="stat-delta"')['data-intent']).toBe('negative')
    expect(attrsOf(body(h(StatDelta, { trend: 'down', intent: 'positive' }, 'x')), 'data-tobi="stat-delta"')['data-intent']).toBe('positive')
    expect(attrsOf(body(h(StatDelta, { trend: 'flat' }, 'x')), 'data-tobi="stat-delta"')['data-intent']).toBe('neutral')
  })
})
