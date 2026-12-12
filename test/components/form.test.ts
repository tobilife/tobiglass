// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Form, FormControl, FormField, type FormFieldProps } from '../../src/react/form'
import { attrsOf, body, count, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const field = (props: Partial<FormFieldProps> = {}) =>
  h(FormField, {
    name: 'email',
    label: 'Email',
    description: 'We only send receipts.',
    messages: { valueMissing: 'Enter your email.' },
    ...props,
    children: h(FormControl, { type: 'email', required: true, autoComplete: 'email' }),
  })

describe('Form', () => {
  it('is a real form that keeps native validation and passes its props', () => {
    const html = body(h(Form, { id: 'signup', action: '/join', method: 'post' }, field()))
    expect(tagOf(html, 'data-tobi="form"')).toBe('form')
    const form = attrsOf(html, 'data-tobi="form"')
    expect(form).toMatchObject({ id: 'signup', action: '/join', method: 'post' })
    // 브라우저의 검증을 끄지 않는다: 오류는 Field가 칸 아래로 옮긴다
    expect(form.novalidate).toBeUndefined()
  })

  it('names the control with its label both ways and points it at the description', () => {
    const html = body(h(Form, null, field()))
    expect(tagOf(html, 'data-tobi="form-control"')).toBe('input')
    const control = attrsOf(html, 'data-tobi="form-control"')
    expect(control).toMatchObject({ type: 'email', name: 'email', autocomplete: 'email' })
    expect('required' in control).toBe(true)
    const label = attrsOf(html, 'data-slot="field-label"')
    expect(tagOf(html, 'data-slot="field-label"')).toBe('label')
    expect(label.for).toBe(control.id)
    expect(control['aria-labelledby']).toBe(label.id)
    const description = attrsOf(html, 'data-slot="field-description"')
    expect(html).toContain('We only send receipts.</p>')
    expect(control['aria-describedby']?.split(' ')).toContain(description.id)
  })

  it('shows no error and no invalid state before a submit', () => {
    const html = body(h(Form, null, field()))
    expect(attrsOf(html, 'data-tobi="form-control"')['aria-invalid']).toBeUndefined()
    expect(html).not.toContain('data-slot="field-error"')
    expect(html).not.toContain('Enter your email.')
    expect(attrsOf(html, 'data-tobi="form-field"')['data-invalid']).toBeUndefined()
  })

  it('shows an error your code sets at once, wired by aria-invalid and aria-describedby', () => {
    const html = body(h(Form, null, field({ error: 'That address is already taken.' })))
    const control = attrsOf(html, 'data-tobi="form-control"')
    expect(control['aria-invalid']).toBe('true')
    const error = attrsOf(html, 'data-slot="field-error"')
    expect(html).toMatch(/data-slot="field-error"[^>]*>That address is already taken\.<\/div>/)
    expect(control['aria-describedby']?.split(' ')).toContain(error.id)
    expect(attrsOf(html, 'data-tobi="form-field"')).toHaveProperty('data-invalid')
    // 정해 둔 브라우저 문장은 내 오류가 있을 때 보이지 않는다
    expect(html).not.toContain('Enter your email.')
  })

  it('lets an explicit invalid={false} win when no error is given', () => {
    const html = body(h(Form, null, field({ invalid: false })))
    expect(attrsOf(html, 'data-tobi="form-control"')['aria-invalid']).toBeUndefined()
    expect(html).not.toContain('data-slot="field-error"')
  })

  it('puts its stylesheet in the head once, with the well, the error colour, and the transparency and forced-colour fallbacks', () => {
    const html = page(h(Form, null, field(), field({ name: 'b', label: 'B' })))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-form')).toHaveLength(1)
    expect(count(head, '[data-tobi=form]{display:grid')).toBe(1)
    expect(head).toMatch(/\[data-tobi=form-control\]\{[^}]*background:var\(--tobi-well\)/)
    expect(head).toMatch(/\[data-tobi=form-control\]\[aria-invalid=true\]\{border-color:var\(--tobi-danger\)/)
    expect(head).toMatch(/\[data-tobi=form-field\] \[data-slot=field-error\]\{[^}]*color:var\(--tobi-danger\)/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{\[data-tobi=form-control\]\{transition:none/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=form-control\]\{background:Canvas/)
    expect(head).toMatch(/forced-colors:active\)\{\[data-tobi=form-control\]\[aria-invalid=true\]\{border-width:2px/)
  })
})
