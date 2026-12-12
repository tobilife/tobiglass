// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { SwitchField } from '../../src/react/switch-field'
import { attrsOf, body, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const wifi = (props: Record<string, unknown> = {}) => h(SwitchField, { name: 'wifi', label: 'Wi-Fi', description: 'Join known networks automatically', ...props } as never)
const textOf = (html: string, id: string): string | undefined => html.match(new RegExp(`id="${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>([^<]*)<`))?.[1]

describe('SwitchField', () => {
  it('is one <label> row holding the text first and the switch after it', () => {
    const html = body(wifi())
    expect(tagOf(html, 'data-tobi="switch-field"')).toBe('label')
    const text = html.indexOf('data-tobi="switch-field-text"')
    const control = html.indexOf('role="switch"')
    expect(text).toBeGreaterThan(-1)
    expect(control).toBeGreaterThan(text)
    // 스위치와 숨은 입력칸이 모두 줄 안에 있다: 줄 어디를 눌러도 스위치가 받는다
    expect(html.indexOf('</label>')).toBeGreaterThan(html.search(/<input[^>]*name="wifi"/))
  })

  it('is a switch button named by the label and described by the description', () => {
    const html = body(wifi({ defaultChecked: true }))
    expect(tagOf(html, 'role="switch"')).toBe('button')
    const a = attrsOf(html, 'role="switch"')
    expect(a['data-tobi']).toBe('switch-field-control')
    expect(a.type).toBe('button')
    expect(a['aria-checked']).toBe('true')
    expect(a).toHaveProperty('data-checked')
    expect(textOf(html, a['aria-labelledby']!)).toBe('Wi-Fi')
    expect(textOf(html, a['aria-describedby']!)).toBe('Join known networks automatically')
  })

  it('leaves aria-describedby off without a description, and starts off by default', () => {
    const a = attrsOf(body(wifi({ description: undefined })), 'role="switch"')
    expect(a).not.toHaveProperty('aria-describedby')
    expect(a['aria-checked']).toBe('false')
    expect(a).toHaveProperty('data-unchecked')
  })

  it('submits through a hidden native checkbox with its name and value', () => {
    const input = attrsOf(body(wifi({ defaultChecked: true, value: 'yes' })), 'name="wifi"')
    expect(input.type).toBe('checkbox')
    expect(input.value).toBe('yes')
    expect(input).toHaveProperty('checked')
    expect(input['aria-hidden']).toBe('true')
    expect(attrsOf(body(wifi()), 'name="wifi"')).not.toHaveProperty('checked')
  })

  it('marks the row and the switch when disabled', () => {
    const html = body(wifi({ disabled: true }))
    expect(attrsOf(html, 'data-tobi="switch-field"')).toHaveProperty('data-disabled')
    expect(attrsOf(html, 'role="switch"')).toHaveProperty('disabled')
    expect(attrsOf(body(wifi()), 'data-tobi="switch-field"')).not.toHaveProperty('data-disabled')
  })

  it('draws a track and a thumb inside the switch', () => {
    const html = body(wifi())
    expect(html).toMatch(/role="switch"[^>]*>[^]*class="track"[^]*class="[^"]*thumb/)
  })

  it('puts its stylesheet in the head once: 44 point row, mirrored thumb, reduced transparency, forced colours', () => {
    const html = page(wifi(), wifi({ name: 'bt', label: 'Bluetooth' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-switch-field')).toHaveLength(1)
    expect(head).toMatch(/\[data-tobi=switch-field\]\{[^}]*min-height:44px/)
    expect(head).toMatch(/\[data-tobi=switch-field\]\{[^}]*justify-content:space-between/)
    // 서버 렌더에서도 켜진 스위치의 손잡이는 끝에 있다
    expect(head).toMatch(/\[data-tobi=switch-field-control\]\[data-checked\]\{--_p:1\}/)
    expect(head).toMatch(/\[data-tobi=switch-field-control\]:dir\(rtl\) \.thumb\{left:auto;right:calc/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=switch-field-control\]\{--switch-off:#8e8e93\}/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*\[data-tobi=switch-field-control\]\[data-checked\] \.track\{background:Highlight/)
  })
})
