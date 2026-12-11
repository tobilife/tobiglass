// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { OTPInput } from '../../src/react/otp-input'
import { attrsOf, body, count, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const SLOT = 'data-tobi="otp-input-slot"'

describe('OTPInput', () => {
  it('is one real input, named by its aria-label, that phones and password managers can fill with a code', () => {
    const html = body(h(OTPInput, { 'aria-label': 'Verification code', name: 'code', id: 'otp' }))
    expect(count(html, '<input')).toBe(1)
    expect(attrsOf(html, 'id="otp"')).toMatchObject({ type: 'text', name: 'code', 'aria-label': 'Verification code', autocomplete: 'one-time-code', inputmode: 'numeric', maxlength: '6', minlength: '6' })
    expect(tagOf(html, 'id="otp"')).toBe('input')
    // 이름은 입력에 붙는다: 칸들을 감싸는 뿌리에는 없다
    expect(attrsOf(html, 'data-tobi="otp-input"')).not.toHaveProperty('aria-label')
  })

  it('draws six slots by default, hidden from screen readers, since the input is what is read', () => {
    const html = body(h(OTPInput, { 'aria-label': 'Code' }))
    expect(count(html, SLOT)).toBe(6)
    expect(attrsOf(html, SLOT)['aria-hidden']).toBe('true')
    expect(attrsOf(html, 'data-tobi="otp-input-group"')['aria-hidden']).toBe('true')
    expect(html).not.toContain('data-tobi="otp-input-separator"')
  })

  it('draws as many slots as maxLength asks for', () => {
    const html = body(h(OTPInput, { 'aria-label': 'Code', maxLength: 4 }))
    expect(count(html, SLOT)).toBe(4)
    expect(attrsOf(html, 'type="text"').maxlength).toBe('4')
  })

  it('splits the slots into groups with a hidden separator between them, and the groups set the length', () => {
    const html = body(h(OTPInput, { 'aria-label': 'Code', groups: [3, 3, 2] }))
    expect(count(html, SLOT)).toBe(8)
    expect(count(html, 'data-tobi="otp-input-group"')).toBe(3)
    expect(count(html, 'data-tobi="otp-input-separator"')).toBe(2)
    expect(attrsOf(html, 'data-tobi="otp-input-separator"')['aria-hidden']).toBe('true')
    expect(attrsOf(html, 'type="text"').maxlength).toBe('8')
  })

  it('shows a default code in its slots and its input', () => {
    const html = body(h(OTPInput, { 'aria-label': 'Code', defaultValue: '42' }))
    expect(attrsOf(html, 'type="text"').value).toBe('42')
    expect(html).toMatch(/data-tobi="otp-input-slot"[^>]*>4</)
    expect(html).toMatch(/data-tobi="otp-input-slot"[^>]*>2</)
    expect(attrsOf(html, SLOT)).toHaveProperty('data-filled')
  })

  it('takes letters when asked, with a text keyboard', () => {
    expect(attrsOf(body(h(OTPInput, { 'aria-label': 'Code', pattern: 'alphanumeric' })), 'type="text"').inputmode).toBe('text')
  })

  it('marks a disabled code and disables its input', () => {
    const html = body(h(OTPInput, { 'aria-label': 'Code', disabled: true }))
    expect(attrsOf(html, 'data-tobi="otp-input"')).toHaveProperty('data-disabled')
    expect(attrsOf(html, 'type="text"')).toHaveProperty('disabled')
  })

  it('puts its stylesheet in the head once, with 44px slots, a forced focus ring, reduced motion and forced colours rules', () => {
    const html = page(h(OTPInput, { 'aria-label': 'a' }), h(OTPInput, { 'aria-label': 'b' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-otp-input')).toHaveLength(1)
    expect(head).toMatch(/\[data-tobi=otp-input-slot\]\{[^}]*width:var\(--otp-slot-width,44px\);height:52px/)
    // UI SDK가 입력에 인라인으로 outline:none을 준다: 링은 !important로 이겨야 보인다
    expect(head).toMatch(/\[data-tobi=otp-input\] input:focus-visible\{outline:[^;}]*!important/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^@]*\[data-tobi=otp-input-caret\]\{animation:none\}/)
    expect(head).toContain('forced-colors:active')
  })
})
