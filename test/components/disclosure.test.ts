// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Disclosure, DisclosurePanel, DisclosureTrigger } from '../../src/react/disclosure'
import { attrsOf, body, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const section = (props: Record<string, unknown> = {}, panel: Record<string, unknown> = {}) =>
  h(Disclosure, props as never, h(DisclosureTrigger, null, 'Shipping'), h(DisclosurePanel, panel as never, h('p', { id: 'content' }, 'Two days.')))

describe('Disclosure', () => {
  it('is a real button that says it is collapsed, with the panel out of the page', () => {
    const html = body(section())
    expect(attrsOf(html, 'data-tobi="disclosure"')).toHaveProperty('data-closed')
    expect(tagOf(html, 'data-tobi="disclosure-trigger"')).toBe('button')
    const trigger = attrsOf(html, 'data-tobi="disclosure-trigger"')
    expect(trigger).toMatchObject({ type: 'button', 'aria-expanded': 'false' })
    expect(trigger).not.toHaveProperty('aria-controls')
    expect(html).not.toContain('data-tobi="disclosure-panel"')
    expect(html).not.toContain('id="content"')
  })

  it('names the button by its text, with a hidden chevron before it', () => {
    const html = body(section())
    expect(attrsOf(html, 'data-tobi="disclosure-chevron"')['aria-hidden']).toBe('true')
    expect(html).toMatch(/data-tobi="disclosure-chevron"[^>]*><svg[\s\S]*<\/span><span data-tobi="disclosure-label">Shipping<\/span>/)
  })

  it('open, points the button at the panel and wraps the content', () => {
    const html = body(section({ defaultOpen: true }))
    const trigger = attrsOf(html, 'data-tobi="disclosure-trigger"')
    expect(trigger['aria-expanded']).toBe('true')
    const panel = attrsOf(html, 'data-tobi="disclosure-panel"')
    expect(panel.id).toBeTruthy()
    expect(trigger['aria-controls']).toBe(panel.id)
    expect(panel).not.toHaveProperty('hidden')
    expect(html).toMatch(/data-tobi="disclosure-body"[^>]*><p id="content">Two days\.<\/p>/)
  })

  it('keeps a closed panel hidden in the page with keepMounted', () => {
    const html = body(section({}, { keepMounted: true }))
    expect(attrsOf(html, 'data-tobi="disclosure-panel"')).toHaveProperty('hidden')
    expect(html).toContain('id="content"')
  })

  it('marks a disabled button without taking it out of the tab order', () => {
    const trigger = attrsOf(body(section({ disabled: true })), 'data-tobi="disclosure-trigger"')
    expect(trigger['aria-disabled']).toBe('true')
    expect(trigger).toHaveProperty('data-disabled')
    expect(trigger).not.toHaveProperty('disabled')
  })

  it('passes props through to its parts', () => {
    const html = body(h(Disclosure, { id: 'd', className: 'c' }, h(DisclosureTrigger, { className: 't' }, 'x')))
    expect(attrsOf(html, 'data-tobi="disclosure"')).toMatchObject({ id: 'd', class: 'c' })
    expect(attrsOf(html, 'data-tobi="disclosure-trigger"').class).toBe('t')
  })

  it('puts its stylesheet in the head once: mirrored chevron, height animation, reduced motion', () => {
    const html = page(section(), section())
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-disclosure')).toHaveLength(1)
    expect(html.slice(html.indexOf('</head>'))).not.toContain('[data-tobi=disclosure-trigger]{')
    expect(head).toMatch(/\[data-tobi=disclosure-chevron\]:dir\(rtl\)\{scale:-1 1\}/)
    expect(head).toMatch(/\[data-tobi=disclosure-panel\]\{height:var\(--collapsible-panel-height,auto\)/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*\[data-tobi=disclosure-chevron\][^{]*\{transition:none/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*\[data-tobi=disclosure-panel\]\{transition:none/)
    expect(head).toContain('min-height:44px')
  })

  it('keeps the focus ring and the chevron visible in forced colours', () => {
    const head = page(section()).split('</head>')[0] ?? ''
    expect(head).toMatch(/forced-colors:active\)\{[^}]*\[data-tobi=disclosure-trigger\]:focus-visible\{outline-color:Highlight/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*\[data-tobi=disclosure-chevron\]\{color:CanvasText/)
  })
})
