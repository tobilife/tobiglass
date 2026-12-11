// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Field, FieldLabel } from '../../src/react/field'
import { PasswordInput } from '../../src/react/password-input'
import { attrsOf, body, count, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const CONTROL = 'data-tobi="password-input-control"'
const TOGGLE = 'data-tobi="password-input-toggle"'

describe('PasswordInput', () => {
  it('is a password field named by its aria-label, filled as the current password and never spellchecked', () => {
    const html = body(h(PasswordInput, { 'aria-label': 'Password', name: 'password', id: 'pw' }))
    expect(tagOf(html, CONTROL)).toBe('input')
    expect(attrsOf(html, CONTROL)).toMatchObject({ type: 'password', id: 'pw', name: 'password', 'aria-label': 'Password', autocomplete: 'current-password', spellcheck: 'false', autocapitalize: 'off' })
    // 이름과 id는 칸에 붙는다: 감싸는 뿌리에는 없다
    const root = attrsOf(html, 'data-tobi="password-input"')
    expect(root).not.toHaveProperty('aria-label')
    expect(root).not.toHaveProperty('id')
  })

  it('has a toggle button after the field, named by what it does, not pressed, controlling the field', () => {
    const html = body(h(PasswordInput, { 'aria-label': 'Password' }))
    expect(tagOf(html, TOGGLE)).toBe('button')
    expect(attrsOf(html, TOGGLE)).toMatchObject({ type: 'button', 'aria-label': 'Show password', 'aria-pressed': 'false', 'aria-controls': attrsOf(html, CONTROL).id })
    expect(attrsOf(html, TOGGLE)).not.toHaveProperty('data-visible')
    expect(html.indexOf(CONTROL)).toBeLessThan(html.indexOf(TOGGLE))
    // 눈 아이콘 둘은 읽히지 않는다
    expect(count(html, '<svg viewBox="0 0 24 24" aria-hidden="true"')).toBe(2)
  })

  it('shows the password from the start with defaultVisible, and says so on the toggle', () => {
    const html = body(h(PasswordInput, { 'aria-label': 'Password', defaultVisible: true }))
    expect(attrsOf(html, CONTROL).type).toBe('text')
    expect(attrsOf(html, TOGGLE)['aria-pressed']).toBe('true')
    expect(attrsOf(html, TOGGLE)).toHaveProperty('data-visible')
  })

  it('passes new-password, a toggle name, a placeholder and length limits to the right parts', () => {
    const html = body(h(PasswordInput, { 'aria-label': 'New password', autoComplete: 'new-password', toggleLabel: 'Show new password', placeholder: 'At least 12 characters', minLength: 12, maxLength: 64 }))
    expect(attrsOf(html, CONTROL)).toMatchObject({ autocomplete: 'new-password', placeholder: 'At least 12 characters', minlength: '12', maxlength: '64' })
    expect(attrsOf(html, TOGGLE)['aria-label']).toBe('Show new password')
  })

  it('takes its label and its form name from a Field', () => {
    const html = body(h(Field, { name: 'secret' }, h(FieldLabel, null, 'Password'), h(PasswordInput, null)))
    const target = attrsOf(html, 'data-slot="field-label"').for
    expect(target).toBeTruthy()
    expect(attrsOf(html, 'type="password"')).toMatchObject({ id: target, name: 'secret' })
  })

  it('disables the field and the toggle together', () => {
    const html = body(h(PasswordInput, { 'aria-label': 'Password', disabled: true }))
    expect(attrsOf(html, 'data-tobi="password-input"')).toHaveProperty('data-disabled')
    expect(attrsOf(html, CONTROL)).toHaveProperty('disabled')
    // 묶기 전에는 aria-disabled도 있지만, 묶은 뒤 남는 것은 disabled다
    expect(attrsOf(html, TOGGLE)).toHaveProperty('disabled')
  })

  it('puts its stylesheet in the head once, with a 44px toggle, reduced motion, transparency and forced colours rules', () => {
    const html = page(h(PasswordInput, { 'aria-label': 'a' }), h(PasswordInput, { 'aria-label': 'b' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-password-input')).toHaveLength(1)
    expect(head).toMatch(/\[data-tobi=password-input\] button\{[^}]*width:44px;min-height:44px/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*\[data-tobi=password-input\][^{]*\{transition:none/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=password-input\]/)
    expect(head).toMatch(/forced-colors:active\)\{\[data-tobi=password-input\]\{border-color:CanvasText/)
  })
})
