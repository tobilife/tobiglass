// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Spinner } from '../../src/react/spinner'
import { attrsOf, body, count, failOnReactWarnings } from './helpers'

failOnReactWarnings()

describe('Spinner', () => {
  it('is an indeterminate progress bar named "Loading"', () => {
    const a = attrsOf(body(h(Spinner)), 'data-tobi="spinner"')
    expect(a.role).toBe('progressbar')
    expect(a['aria-label']).toBe('Loading')
    expect(a).not.toHaveProperty('aria-valuenow')
  })

  it('takes a label, or hides itself when the label is false', () => {
    expect(attrsOf(body(h(Spinner, { label: 'Saving' })), 'data-tobi="spinner"')['aria-label']).toBe('Saving')
    const hidden = attrsOf(body(h(Spinner, { label: false })), 'data-tobi="spinner"')
    expect(hidden['aria-hidden']).toBe('true')
    expect(hidden).not.toHaveProperty('role')
  })

  it('draws eight spokes and takes a size', () => {
    const html = body(h(Spinner, { size: 32 }))
    expect(count(html, '<line')).toBe(8)
    expect(attrsOf(html, 'data-tobi="spinner"').style).toContain('--spinner-size:32px')
  })
})
