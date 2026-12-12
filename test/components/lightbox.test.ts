// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Lightbox, type LightboxImage, LightboxTrigger } from '../../src/react/lightbox'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const IMAGES: LightboxImage[] = [
  { src: 'dunes.jpg', alt: 'Red dunes at dawn', width: 800, height: 500, caption: 'Dawn over the dunes' },
  { src: 'sea.jpg', alt: 'Blue sea under clouds' },
  { src: 'hills.jpg', alt: 'Green hills in the rain' },
]

// 그림 설명은 빠뜨릴 수 없다: 타입이 막는다 (tsc가 이 줄을 검사한다)
// @ts-expect-error alt is required
export const missingAlt: LightboxImage = { src: 'x.jpg' }

const open = (props: Partial<Parameters<typeof Lightbox>[0]> = {}): string => body(h(Lightbox, { images: IMAGES, defaultOpen: true, ...props }))
const content = (html: string): Record<string, string> => attrsOf(html, 'data-slot="dialog-content"')

describe('Lightbox', () => {
  it('opens as a labelled modal dialog with a hidden title', () => {
    const html = open({ label: 'Trip photos' })
    const attrs = content(html)
    expect(attrs).toMatchObject({ 'data-tobi': 'lightbox', role: 'dialog', 'aria-modal': 'true' })
    const title = attrsOf(html, 'data-tobi="lightbox-title"')
    expect(attrs['aria-labelledby']).toBe(title.id)
    expect(html).toMatch(/data-tobi="lightbox-title"[^>]*>Trip photos</)
    expect(attrsOf(html, 'data-slot="dialog-backdrop"')['data-tobi']).toBe('lightbox')
  })

  it('shows the first picture with its alt text, size and caption, and a live counter', () => {
    const html = open()
    expect(attrsOf(html, 'decoding="async"')).toMatchObject({ src: 'dunes.jpg', alt: 'Red dunes at dawn', width: '800', height: '500' })
    expect(html).toMatch(/<figcaption>Dawn over the dunes<\/figcaption>/)
    expect(attrsOf(html, 'data-tobi="lightbox-stage"')['aria-live']).toBe('polite')
    expect(html).toMatch(/data-tobi="lightbox-counter"[^>]*>1 of 3</)
    expect(count(html, '<img')).toBe(1)
  })

  it('starts at defaultIndex or follows a controlled index, and formats the counter', () => {
    const third = open({ defaultIndex: 2 })
    expect(attrsOf(third, 'decoding="async"').alt).toBe('Green hills in the rain')
    expect(third).toMatch(/>3 of 3</)
    expect(third).not.toContain('<figcaption')
    expect(attrsOf(open({ index: 1 }), 'decoding="async"').alt).toBe('Blue sea under clouds')
    expect(open({ index: 1, formatCounter: (i, n) => `Photo ${i + 1}/${n}` })).toMatch(/>Photo 2\/3</)
  })

  it('names the previous, next and close buttons and marks the ends without disabling them', () => {
    const html = open()
    const previous = attrsOf(html, 'data-step="previous"')
    const next = attrsOf(html, 'data-step="next"')
    expect(previous).toMatchObject({ type: 'button', 'aria-label': 'Previous image', 'aria-disabled': 'true' })
    expect(previous).not.toHaveProperty('disabled')
    expect(next).toMatchObject({ type: 'button', 'aria-label': 'Next image' })
    expect(next).not.toHaveProperty('aria-disabled')
    expect(attrsOf(open({ defaultIndex: 2 }), 'data-step="next"')['aria-disabled']).toBe('true')
    expect(attrsOf(html, 'data-slot="dialog-close"')).toMatchObject({ 'aria-label': 'Close', 'data-tobi': 'lightbox-button' })
    const named = open({ closeLabel: 'Done', previousLabel: 'Back', nextLabel: 'Forward' })
    expect(attrsOf(named, 'data-slot="dialog-close"')['aria-label']).toBe('Done')
    expect(attrsOf(named, 'data-step="previous"')['aria-label']).toBe('Back')
    expect(attrsOf(named, 'data-step="next"')['aria-label']).toBe('Forward')
  })

  it('never marks an end when it loops', () => {
    const html = open({ loop: true })
    expect(attrsOf(html, 'data-step="previous"')).not.toHaveProperty('aria-disabled')
    expect(attrsOf(open({ loop: true, defaultIndex: 2 }), 'data-step="next"')).not.toHaveProperty('aria-disabled')
  })

  it('drops the step buttons for a single picture', () => {
    const html = body(h(Lightbox, { images: [IMAGES[0]!], defaultOpen: true }))
    expect(html).not.toContain('data-step=')
    expect(html).toContain('data-slot="dialog-close"')
  })

  it('renders nothing of the viewer while closed, only its named triggers', () => {
    const html = body(h(Lightbox, { images: IMAGES }, h(LightboxTrigger, { index: 1, 'aria-label': 'View Blue sea under clouds' }, h('img', { src: 'sea.jpg', alt: '' }))))
    expect(html).not.toContain('role="dialog"')
    expect(html).not.toContain('data-tobi="lightbox-counter"')
    const trigger = attrsOf(html, 'data-tobi="lightbox-trigger"')
    expect(trigger).toMatchObject({ type: 'button', 'aria-label': 'View Blue sea under clouds', 'aria-haspopup': 'dialog' })
    // 모달 다이얼로그의 여는 단추에는 UI SDK가 aria-expanded를 달지 않는다 (열린 동안 단추는 inert다)
    expect(trigger).not.toHaveProperty('aria-expanded')
  })

  it('puts its stylesheet in the head once, with reduced motion, reduced transparency and forced colours rules', () => {
    const html = page(h(Lightbox, { images: IMAGES, defaultOpen: true }), h(Lightbox, { images: IMAGES }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-lightbox')).toHaveLength(1)
    expect(html.slice(html.indexOf('</head>'))).not.toContain('[data-tobi=lightbox-button]{')
    // 움직임을 줄이면 커지지 않고 흐려지기만 한다
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*\[data-slot=dialog-content\]\[data-tobi=lightbox\]\{transition:opacity[^}]*\}[^}]*\{scale:1\}/)
    // 투명도를 줄이면 막이 검게 차고 단추도 단색이 된다
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-slot=dialog-backdrop\]\[data-tobi=lightbox\]\{background:#000\}\[data-tobi=lightbox-button\]\{background-color:#1c1c1e\}/)
    expect(head).toMatch(/forced-colors:active\)\{\[data-tobi=lightbox-button\]\{border:1px solid ButtonText/)
    // 오른쪽에서 왼쪽으로 쓰면 꺾쇠가 뒤집힌다
    expect(head).toContain(':dir(rtl)[data-tobi=lightbox-button][data-step] svg{scale:-1 1}')
  })
})
