// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { CoachMark, type CoachMarkStep } from '../../src/react/coach-mark'
import { attrsOf, body, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const STEPS: CoachMarkStep[] = [
  { anchor: '#search', title: 'Search everything', text: 'Find files, people and settings.' },
  { anchor: '#new', title: 'Start something new', text: 'Create a file from a template.' },
  { anchor: '#help', title: 'Ask for help' },
]

const mark = (props: Partial<Parameters<typeof CoachMark>[0]> = {}): string => body(h(CoachMark, { steps: STEPS, defaultOpen: true, ...props }))

describe('CoachMark', () => {
  it('renders nothing while closed and imports without a DOM', () => {
    expect(typeof document).toBe('undefined')
    expect(body(h(CoachMark, { steps: STEPS }))).not.toContain('data-tobi="coach-mark"')
    // 같은 단계를 열면 그려진다: 닫힘만 보면 아무것도 그리지 않는 구현도 통과하므로 짝으로 본다
    expect(body(h(CoachMark, { steps: STEPS, defaultOpen: true }))).toContain('data-tobi="coach-mark"')
  })

  it('is a dialog named by the step title and described by its text', () => {
    const html = mark()
    const content = attrsOf(html, 'data-slot="popover-content"')
    expect(content).toMatchObject({ 'data-tobi': 'coach-mark', role: 'dialog' })
    expect(content).not.toHaveProperty('aria-modal')
    // 브라우저에서 붙으면 제목이 이름이 된다 (서버에서는 UI SDK가 아직 제목이 있는지 모른다)
    expect(attrsOf(html, 'data-slot="popover-title"').id).toMatch(/-title$/)
    expect(html).toMatch(/data-slot="popover-title"[^>]*>Search everything</)
    expect(html).toMatch(/data-slot="popover-description"[^>]*>Find files, people and settings\.</)
  })

  it('points at the anchor with a hidden arrow', () => {
    const arrow = attrsOf(mark(), 'data-tobi="coach-mark-arrow"')
    expect(arrow['aria-hidden']).toBe('true')
    expect(arrow['data-slot']).toBe('popover-arrow')
  })

  it('reads out each new step politely', () => {
    expect(attrsOf(mark(), 'data-tobi="coach-mark-body"')['aria-live']).toBe('polite')
  })

  it('counts the steps and moves on with Next, ending with Done', () => {
    const first = mark()
    expect(first).toMatch(/data-tobi="coach-mark-count"[^>]*>1 of 3</)
    expect(attrsOf(first, 'data-tobi="coach-mark-next"').type).toBe('button')
    expect(first).toMatch(/data-tobi="coach-mark-next"[^>]*>Next</)
    const middle = mark({ defaultStep: 1 })
    expect(middle).toMatch(/>Start something new</)
    expect(middle).toMatch(/>2 of 3</)
    const last = mark({ step: 2 })
    expect(last).toMatch(/>Ask for help</)
    expect(last).toMatch(/data-tobi="coach-mark-next"[^>]*>Done</)
    expect(last).not.toContain('data-slot="popover-description"')
    expect(mark({ step: 2, doneLabel: 'Got it', formatCount: (s, n) => `Step ${s + 1} of ${n}` })).toMatch(/>Step 3 of 3<[^]*>Got it</)
    expect(mark({ nextLabel: 'Continue' })).toMatch(/data-tobi="coach-mark-next"[^>]*>Continue</)
  })

  it('shows Done without a count for a single step', () => {
    const html = body(h(CoachMark, { steps: [STEPS[0]!], defaultOpen: true }))
    expect(html).not.toContain('data-tobi="coach-mark-count"')
    expect(html).toMatch(/data-tobi="coach-mark-next"[^>]*>Done</)
  })

  it('has a named close button', () => {
    expect(attrsOf(mark(), 'data-tobi="coach-mark-close"')).toMatchObject({ 'data-slot': 'popover-close', 'aria-label': 'Close' })
    expect(attrsOf(mark({ closeLabel: 'End tour' }), 'data-tobi="coach-mark-close"')['aria-label']).toBe('End tour')
  })

  it('puts its stylesheet in the head once, with reduced motion, reduced transparency and forced colours rules', () => {
    const html = page(h(CoachMark, { steps: STEPS, defaultOpen: true }), h(CoachMark, { steps: STEPS }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-coach-mark')).toHaveLength(1)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{\[data-slot=popover-content\]\[data-tobi=coach-mark\]\{transition:opacity[^}]*\}[^}]*\{scale:1\}/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=coach-mark-arrow\]\{background:var\(--glass-solid,Canvas\)/)
    expect(head).toMatch(/forced-colors:active\)\{\[data-slot=popover-content\]\[data-tobi=coach-mark\]\{border:1px solid CanvasText\}\[data-tobi=coach-mark-arrow\]\{background:CanvasText\}/)
    // 화살표는 판이 열린 쪽의 반대 가장자리에 붙는다
    expect(head).toContain('[data-tobi=coach-mark-arrow][data-side=bottom]{top:-7px;')
    // 팝업과 같은 유리판이되, 화살표가 잘리지 않게 넘침을 보인다
    expect(head).toMatch(/\[data-slot=popover-content\]\[data-tobi=coach-mark\]\{[^}]*--popup-tint[^}]*overflow:visible/)
  })
})
