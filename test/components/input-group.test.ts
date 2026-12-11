// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { InputGroup, InputGroupAddon, type InputGroupProps } from '../../src/react/input-group'
import { attrsOf, body, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const group = (props: InputGroupProps = {}) =>
  h(InputGroup, props, h(InputGroupAddon, { id: 'pre' }, 'https://'), h('input', { 'aria-label': 'Website', 'aria-describedby': 'pre', name: 'site' }), h(InputGroupAddon, null, '.com'))

describe('InputGroup', () => {
  it('is one plain wrapper with its addons and the input in order, adding no role or name', () => {
    const html = body(group())
    expect(tagOf(html, 'data-tobi="input-group"')).toBe('div')
    const a = attrsOf(html, 'data-tobi="input-group"')
    expect(a).not.toHaveProperty('role')
    expect(a).not.toHaveProperty('aria-label')
    const [pre, input, post] = [html.indexOf('https://'), html.indexOf('<input'), html.indexOf('.com')]
    expect(pre).toBeGreaterThan(html.indexOf('data-tobi="input-group"'))
    expect(pre).toBeLessThan(input)
    expect(input).toBeLessThan(post)
  })

  it('leaves the addon text out of the input: its name and value stay its own', () => {
    const html = body(group())
    const input = attrsOf(html, 'aria-label="Website"')
    expect(input['aria-label']).toBe('Website')
    expect(input).not.toHaveProperty('value')
    expect(input['aria-describedby']).toBe('pre')
    expect(attrsOf(html, 'id="pre"')['data-tobi']).toBe('input-group-addon')
  })

  it('passes its own props through', () => {
    const html = body(group({ id: 'g', className: 'c' }))
    expect(attrsOf(html, 'data-tobi="input-group"')).toMatchObject({ id: 'g', class: 'c' })
  })

  it('puts its stylesheet in the head once, with the ring on the whole group, reduced motion and forced colours', () => {
    const html = page(group(), group())
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-input-group')).toHaveLength(1)
    expect(html.slice(html.indexOf('</head>'))).not.toContain('[data-tobi=input-group]')
    expect(head).toMatch(/\[data-tobi=input-group\]:focus-within\{[^}]*box-shadow/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{\[data-tobi=input-group\]\{transition:none/)
    expect(head).toMatch(/forced-colors:active\)\{\[data-tobi=input-group\]\{border-color:CanvasText/)
    // --tobi-well은 비친다: 투명도를 줄이면 단단한 바탕
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=input-group\]\{background:Canvas/)
  })
})
