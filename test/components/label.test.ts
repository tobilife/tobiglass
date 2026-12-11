// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Label } from '../../src/react/label'
import { attrsOf, body, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

describe('Label', () => {
  it('is a native label pointing at its control', () => {
    const html = body(h(Label, { htmlFor: 'email' }, 'Email'))
    expect(tagOf(html, 'data-tobi="label"')).toBe('label')
    expect(attrsOf(html, 'data-tobi="label"').for).toBe('email')
    expect(html).toMatch(/data-tobi="label"[^>]*>Email<\/label>/)
  })

  it('keeps an id of its own, so controls a <label> cannot reach can point at it', () => {
    expect(attrsOf(body(h(Label, { htmlFor: 'x' }, 'X')), 'data-tobi="label"').id).toBeTruthy()
    expect(attrsOf(body(h(Label, { htmlFor: 'x', id: 'mine' }, 'X')), 'data-tobi="label"').id).toBe('mine')
  })

  it('shows a required asterisk that is hidden from screen readers, which read "required" instead', () => {
    const html = body(h(Label, { htmlFor: 'email', required: true }, 'Email'))
    expect(attrsOf(html, 'data-tobi="label-required"')['aria-hidden']).toBe('true')
    expect(html).toMatch(/data-tobi="label-required"[^>]*>\*<\/span>/)
    expect(html).toMatch(/data-tobi="sr"[^>]*>required<\/span>/)
    // 이름과 표시 사이에 빈칸: "Email required"로 읽힌다
    expect(html).toMatch(/>Email(<!-- -->)? <span data-tobi="label-required"/)
    expect(html.indexOf('Email')).toBeLessThan(html.indexOf('label-required'))
  })

  it('reads its own words for required when given, and draws nothing extra otherwise', () => {
    expect(body(h(Label, { htmlFor: 'e', required: true, requiredLabel: 'obligatoire' }, 'Courriel'))).toMatch(/data-tobi="sr"[^>]*>obligatoire</)
    const plain = body(h(Label, { htmlFor: 'e' }, 'Email'))
    expect(plain).not.toContain('label-required')
    expect(plain).not.toContain('data-tobi="sr"')
  })

  it('does not pass required or requiredLabel to the element', () => {
    const a = attrsOf(body(h(Label, { htmlFor: 'e', required: true, requiredLabel: 'x' }, 'E')), 'data-tobi="label"')
    expect(a).not.toHaveProperty('required')
    expect(a).not.toHaveProperty('requiredlabel')
    expect(a).not.toHaveProperty('requiredLabel')
  })

  it('puts its stylesheet in the head once, with a visually hidden helper and forced colours', () => {
    const html = page(h(Label, { htmlFor: 'a', required: true }, 'A'), h(Label, { htmlFor: 'b' }, 'B'))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-label')).toHaveLength(1)
    expect(head).toMatch(/\[data-tobi=sr\]\{position:absolute;width:1px/)
    expect(head).toMatch(/forced-colors:active\)\{\[data-tobi=label-required\]\{color:CanvasText/)
  })
})
