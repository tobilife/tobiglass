// @vitest-environment node
import { createElement as h } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ShareSheet, ShareSheetTrigger, type ShareTarget } from '../../src/react/share-sheet'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()
afterEach(() => vi.unstubAllGlobals())

const TARGETS: ShareTarget[] = [
  { label: 'Email', icon: h('svg', { id: 'mail' }), href: ({ url, title }) => `mailto:?subject=${encodeURIComponent(title ?? '')}&body=${encodeURIComponent(url)}` },
  { label: 'Messages', onSelect: () => {} },
  { label: 'Forum', href: 'https://forum.example/new' },
]

const sheet = (props: Partial<Parameters<typeof ShareSheet>[0]> = {}): string =>
  body(h(ShareSheet, { url: 'https://example.com/post/42', title: 'Glass in the browser', targets: TARGETS, defaultOpen: true, ...props }, h(ShareSheetTrigger, null, 'Share')))

describe('ShareSheet', () => {
  it('renders on the server without touching navigator or the clipboard', () => {
    // 렌더 중에 navigator를 읽으면 여기서 던진다
    vi.stubGlobal('navigator', undefined)
    expect(() => sheet()).not.toThrow()
    expect(() => body(h(ShareSheet, { url: 'https://example.com' }, h(ShareSheetTrigger, null, 'Share')))).not.toThrow()
  })

  it('has a trigger button that says it opens a dialog', () => {
    const html = body(h(ShareSheet, { url: 'https://example.com' }, h(ShareSheetTrigger, { id: 'share' }, 'Share')))
    const trigger = attrsOf(html, 'data-tobi="share-sheet-trigger"')
    expect(trigger).toMatchObject({ id: 'share', type: 'button', 'aria-haspopup': 'dialog' })
    // 모달 Dialog 트리거에는 UI SDK가 aria-expanded를 넣지 않는다
    expect(trigger).not.toHaveProperty('aria-expanded')
    expect(html).not.toContain('role="dialog"')
  })

  it('opens as a modal dialog named by its title and described by what is shared', () => {
    const html = sheet()
    const content = attrsOf(html, 'data-slot="dialog-content"')
    expect(content).toMatchObject({ 'data-tobi': 'share-sheet', role: 'dialog', 'aria-modal': 'true' })
    expect(attrsOf(html, 'data-slot="dialog-title"').id).toBe(content['aria-labelledby'])
    expect(html).toMatch(/data-slot="dialog-title"[^>]*>Share</)
    expect(html).toMatch(/data-slot="dialog-description"[^>]*>Glass in the browser</)
    expect(sheet({ title: undefined })).toMatch(/data-slot="dialog-description"[^>]*>https:\/\/example\.com\/post\/42</)
    expect(sheet({ label: 'Send to' })).toMatch(/data-slot="dialog-title"[^>]*>Send to</)
  })

  it('lists link targets, button targets and Copy link last, each with a hidden icon', () => {
    const html = sheet()
    expect(attrsOf(html, 'data-tobi="share-sheet-targets"').role).toBe('list')
    expect(count(html, '<li')).toBe(4)
    const email = attrsOf(html, 'href="mailto:')
    expect(email).toMatchObject({ 'data-tobi': 'share-sheet-target', target: '_blank', rel: 'noopener noreferrer' })
    expect(email.href).toBe('mailto:?subject=Glass%20in%20the%20browser&amp;body=https%3A%2F%2Fexample.com%2Fpost%2F42')
    expect(attrsOf(html, 'href="https://forum.example/new"')['target']).toBe('_blank')
    expect(html).toMatch(/<button type="button" data-tobi="share-sheet-target"><span data-tobi="share-sheet-icon" aria-hidden="true"><\/span>Messages<\/button>/)
    expect(html).toContain('<svg id="mail"></svg>')
    const copy = attrsOf(html, 'data-action="copy"')
    expect(copy).toMatchObject({ type: 'button', 'data-tobi': 'share-sheet-target' })
    expect(html).toMatch(/data-action="copy"><span data-tobi="share-sheet-icon" aria-hidden="true"><svg[^]*?<\/span>Copy link<\/button><\/li><\/ul>/)
    expect(sheet({ copyLabel: 'Copy address' })).toContain('</span>Copy address</button>')
  })

  it('always offers Copy link, even with no targets', () => {
    const html = sheet({ targets: undefined })
    expect(count(html, '<li')).toBe(1)
    expect(html).toContain('Copy link')
  })

  it('has an empty polite status for the copy confirmation and a named close button', () => {
    const html = sheet()
    expect(html).toMatch(/<p data-tobi="share-sheet-status" role="status"><\/p>/)
    expect(attrsOf(html, 'data-tobi="share-sheet-close"')).toMatchObject({ 'aria-label': 'Close' })
    expect(attrsOf(sheet({ closeLabel: 'Dismiss' }), 'data-tobi="share-sheet-close"')['aria-label']).toBe('Dismiss')
  })

  it('puts its stylesheet in the head once, with reduced motion, reduced transparency and forced colours rules', () => {
    const html = page(h(ShareSheet, { url: 'a', defaultOpen: true }), h(ShareSheet, { url: 'b' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-share-sheet')).toHaveLength(1)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*\[data-slot=dialog-content\]\[data-tobi=share-sheet\]\{transition:opacity[^}]*\}[^}]*\{scale:1;translate:0 0\}\[data-tobi=share-sheet-target\]\{transition:none\}/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-slot=dialog-backdrop\]\[data-tobi=share-sheet\]\{[^}]+\}:is\(\[data-tobi=share-sheet-icon\],\[data-tobi=share-sheet-close\]\)\{background:color-mix\(in srgb,var\(--tobi-ink\) 9%,Canvas\)\}/)
    expect(head).toMatch(/forced-colors:active\)\{\[data-slot=dialog-content\]\[data-tobi=share-sheet\],\[data-tobi=share-sheet-icon\]\{border:1px solid CanvasText\}/)
    // 패널은 다이얼로그와 같은 유리 상자
    expect(head).toContain('--dialog-radius,32px')
  })
})
