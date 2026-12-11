// @vitest-environment node
import { createElement as h, type ReactElement } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { shadowCss } from '../src/dom/skins/css'
import { lensSkin } from '../src/dom/skins/segmented'
import { SWITCH_CSS } from '../src/dom/skins/switch'
import { thumbSkin } from '../src/dom/skins/thumb'
import { Button } from '../src/react/button'
import { Checkbox } from '../src/react/checkbox'
import { useCountUp, usePress, useReveal, useTilt } from '../src/react/index'
import { lightCss } from '../src/react/parts'
import { SegmentedControl, SegmentedControlItem } from '../src/react/segmented-control'
import { Slider } from '../src/react/slider'
import { Switch } from '../src/react/switch'

// 서버 렌더에서 React가 내는 경고(키, 잘못된 속성, 수화 불일치 원인)를 실패로 본다
const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
afterEach(() => {
  expect(errors).not.toHaveBeenCalled()
  errors.mockClear()
})

const page = (...body: ReactElement[]): string => renderToString(h('html', null, h('head'), h('body', null, ...body)))

/** 칠한 CSS 변수만 기록하는 가짜 요소. */
const fake = () => {
  const painted: Record<string, string> = {}
  return { painted, el: { style: { setProperty: (k: string, v: string) => (painted[k] = v) }, hidden: true } as unknown as HTMLElement }
}

describe('skin CSS', () => {
  it('reads as shadow DOM CSS for the custom elements', () => {
    const css = shadowCss(SWITCH_CSS)
    expect(css).not.toContain('&')
    expect(css).toContain(':host([disabled]){')
    expect(css).toContain(':host .thumb{')
  })

  it('turns into light DOM selectors for the React components', () => {
    expect(lightCss('&{a:1}&([checked]) .t{b:2}&(:active:not([disabled])) .b{c:3}', 'x')).toBe(
      '[data-tobi=x]{a:1}[data-tobi=x][data-checked] .t{b:2}[data-tobi=x]:active:not([data-disabled]) .b{c:3}',
    )
    expect(lightCss('&([checked]:not([indeterminate])) .c{}', 'x')).toBe('[data-tobi=x][data-checked]:not([data-indeterminate]) .c{}')
    expect(lightCss('::slotted(*){a:1}::slotted([disabled]){b:2}::slotted(:focus-visible){c:3}', 's', '.i')).toBe(
      '[data-tobi=s] .i{a:1}[data-tobi=s] .i[data-disabled]{b:2}[data-tobi=s] .i:focus-visible{c:3}',
    )
  })
})

describe('skins without a frame loop', () => {
  it('a thumb paints its position and swell, clamped when asked', () => {
    const host = fake()
    const skin = thumbSkin(host.el, null, { property: '--_f', clamp: true })
    skin.to(0.25, true)
    expect(host.painted).toEqual({ '--_f': '0.2500', '--_a': '0.0000' })
    skin.to(1.4, true)
    expect(host.painted['--_f']).toBe('1.0000')
    expect(skin.target).toBe(1.4)
    skin.destroy()
  })

  it('a switch thumb may overshoot (rubber band)', () => {
    const host = fake()
    thumbSkin(host.el, null, { property: '--_p' }).to(1.1, true)
    expect(host.painted['--_p']).toBe('1.1000')
  })

  it('a lens shows at its place and hides', () => {
    const host = fake()
    const lens = fake()
    const skin = lensSkin(host.el, lens.el)
    skin.place(12.5, 80.4, true)
    expect(lens.el.hidden).toBe(false)
    expect(host.painted).toEqual({ '--_x': '12.50px', '--_w': '80px', '--_a': '0.0000' })
    skin.hide()
    expect(lens.el.hidden).toBe(true)
  })
})

describe('React components on the server', () => {
  it('hoist each stylesheet into <head> once', () => {
    const html = page(h(Switch, { 'aria-label': 'A' }), h(Switch, { 'aria-label': 'B' }), h(Checkbox, { 'aria-label': 'C' }))
    const head = html.slice(0, html.indexOf('</head>'))
    expect(head.match(/<style/g)).toHaveLength(1)
    expect(head).toContain('data-href="tobiglass-switch tobiglass-checkbox"')
    expect(head).toContain('[data-tobi=switch][data-checked]{--_p:1}')
  })

  it('Switch keeps UI SDK semantics and adds the skin parts', () => {
    const html = page(h(Switch, { defaultChecked: true, name: 'wifi', 'aria-label': 'Wi-Fi', glass: { depth: 30 }, motion: false }))
    expect(html).toMatch(/<button[^>]*data-tobi="switch"[^>]*role="switch"[^>]*aria-checked="true"/)
    expect(html).toContain('<span class="track"></span><span class="thumb" data-slot="switch-thumb"')
    expect(html).toMatch(/<input[^>]*type="checkbox"[^>]*name="wifi"[^>]*checked=""/)
    expect(html).not.toMatch(/glass=|motion=/)
  })

  it('Switch passes state-function children through', () => {
    const html = page(h(Switch, { 'aria-label': 'x', children: (state: { checked: boolean }) => h('i', null, String(state.checked)) }))
    expect(html).toContain('<i>false</i>')
  })

  it('Slider labels the real input and starts from the edge-aligned position', () => {
    const html = page(h(Slider, { defaultValue: 30, name: 'vol', 'aria-label': 'Volume' }))
    expect(html).toMatch(/data-tobi="slider"/)
    expect(html).toMatch(/<input aria-label="Volume"[^>]*role="slider"[^>]*value="30"/)
    expect(html).toContain('--slider-thumb-position:30%')
    expect(html).toMatch(/<input[^>]*type="hidden"[^>]*name="vol"[^>]*value="30"/)
  })

  it('Checkbox draws the mark and supports the mixed state', () => {
    const html = page(h(Checkbox, { checked: 'indeterminate', name: 'all', 'aria-label': 'All' }))
    expect(html).toMatch(/role="checkbox"[^>]*aria-checked="mixed"/)
    expect(html).toContain('<path class="dash"')
    expect(html).toContain('<span class="box"></span>')
  })

  it('SegmentedControl renders a radio group with the lens part', () => {
    const html = page(h(SegmentedControl, { defaultValue: 'b', name: 'view', 'aria-label': 'View' }, h(SegmentedControlItem, { value: 'a' }, 'List'), h(SegmentedControlItem, { value: 'b' }, 'Grid')))
    expect(html).toMatch(/data-tobi="segmented-control"[^>]*role="radiogroup"/)
    expect(html).toContain('class="lens" data-slot="segmented-control-indicator"')
    expect(html).toMatch(/role="radio"[^>]*aria-checked="true"[^>]*>Grid</)
  })

  it('Button is UI SDK Button with glass props removed', () => {
    const html = page(h(Button, { className: 'save', disabled: true, glass: { depth: 20 }, press: false }, 'Save'))
    expect(html).toContain('<button class="save" data-slot="button" type="button" disabled="" aria-disabled="true" data-disabled="">Save</button>')
  })
})

describe('motion hooks on the server', () => {
  it('put their attributes in the server markup', () => {
    function Probe() {
      const count = useCountUp(1280)
      const press = usePress()
      expect(typeof press).toBe('function')
      return h('div', null, h('section', useReveal('left', { delay: 80 }), 'a'), h('div', useTilt(8), 'b'), h('b', { ref: count.ref }, count.value))
    }
    expect(renderToString(h(Probe))).toBe('<div><section data-reveal="left" data-reveal-delay="80">a</section><div data-tilt="8">b</div><b>1280</b></div>')
  })
})

describe('clickEcho', () => {
  it('drops an untrusted click that follows a trusted one in the same task, and nothing else', async () => {
    const { clickEcho } = await import('../src/elements/shared')
    const echo = clickEcho()
    const trusted = { isTrusted: true } as Event
    const synthetic = { isTrusted: false } as Event
    expect(echo(synthetic)).toBe(false)
    expect(echo(trusted)).toBe(false)
    expect(echo(synthetic)).toBe(true)
    await new Promise((resolve) => setTimeout(resolve))
    expect(echo(synthetic)).toBe(false)
  })
})
