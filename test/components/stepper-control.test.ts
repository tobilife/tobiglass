// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { StepperControl } from '../../src/react/stepper-control'
import { attrsOf, body, count, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const SPIN = 'data-tobi="stepper-control-value"'
const DEC = 'data-tobi="stepper-control-decrement"'
const INC = 'data-tobi="stepper-control-increment"'

describe('StepperControl', () => {
  it('is a named spin button with its value and range, and no text field', () => {
    const html = body(h(StepperControl, { 'aria-label': 'Guests', min: 1, max: 8, defaultValue: 2 }))
    expect(attrsOf(html, SPIN)).toMatchObject({ role: 'spinbutton', 'aria-label': 'Guests', 'aria-valuenow': '2', 'aria-valuemin': '1', 'aria-valuemax': '8', tabindex: '0' })
    expect(tagOf(html, SPIN)).not.toBe('input')
    // 보이는 입력 칸이 없다: 입력 요소는 폼에 가는 숨은 칸 하나뿐
    expect(count(html, '<input')).toBe(1)
    expect(html).toMatch(/<input[^>]*type="hidden"/)
    // 이름은 회전 단추에 붙는다: 뿌리에는 없다
    expect(attrsOf(html, 'data-tobi="stepper-control"')).not.toHaveProperty('aria-label')
  })

  it('has named decrease and increase halves that control the spin button and stay out of the tab order', () => {
    const html = body(h(StepperControl, { 'aria-label': 'Guests', defaultValue: 2 }))
    const id = attrsOf(html, SPIN).id
    expect(id).toBeTruthy()
    for (const [marker, name] of [
      [DEC, 'Decrease'],
      [INC, 'Increase'],
    ] as const) {
      expect(tagOf(html, marker)).toBe('button')
      expect(attrsOf(html, marker)).toMatchObject({ type: 'button', 'aria-label': name, tabindex: '-1', 'aria-controls': id })
    }
    expect(html.indexOf(DEC)).toBeLessThan(html.indexOf(INC))
    expect(html).toMatch(/stepper-control-increment"[^>]*><svg[^>]*aria-hidden="true"/)
  })

  it('takes its own button names and reads its value through getValueLabel', () => {
    const html = body(h(StepperControl, { 'aria-label': 'Guests', defaultValue: 3, incrementLabel: 'More guests', decrementLabel: 'Fewer guests', getValueLabel: (n: number) => `${n} guests` }))
    expect(attrsOf(html, INC)['aria-label']).toBe('More guests')
    expect(attrsOf(html, DEC)['aria-label']).toBe('Fewer guests')
    expect(attrsOf(html, SPIN)['aria-valuetext']).toBe('3 guests')
  })

  it('disables the half that would step past a bound', () => {
    const html = body(h(StepperControl, { 'aria-label': 'Guests', min: 0, max: 5, defaultValue: 5 }))
    expect(attrsOf(html, INC)).toHaveProperty('disabled')
    expect(attrsOf(html, INC)['aria-disabled']).toBe('true')
    expect(attrsOf(html, DEC)).not.toHaveProperty('disabled')
  })

  it('submits the number under its name', () => {
    const html = body(h(StepperControl, { 'aria-label': 'Guests', name: 'guests', defaultValue: 4 }))
    expect(attrsOf(html, 'type="hidden"')).toMatchObject({ name: 'guests', value: '4' })
  })

  it('has an empty polite status for announcing button presses', () => {
    const html = body(h(StepperControl, { 'aria-label': 'Guests', defaultValue: 4 }))
    expect(html).toMatch(/<span role="status" data-tobi="sr"><\/span>/)
  })

  it('takes the spin button out of the tab order when disabled', () => {
    const html = body(h(StepperControl, { 'aria-label': 'Guests', defaultValue: 2, disabled: true }))
    expect(attrsOf(html, 'data-tobi="stepper-control"')).toHaveProperty('data-disabled')
    expect(attrsOf(html, SPIN)).toMatchObject({ tabindex: '-1', 'aria-disabled': 'true' })
  })

  it('puts its stylesheet in the head once, with 44pt halves, reduced motion, transparency and forced colours rules', () => {
    const html = page(h(StepperControl, { 'aria-label': 'a' }), h(StepperControl, { 'aria-label': 'b' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-stepper-control')).toHaveLength(1)
    expect(head).toMatch(/\[data-tobi=stepper-control\] button\{[^}]*width:48px;height:44px/)
    expect(head).toMatch(/\[data-tobi=stepper-control\] \[role=spinbutton\]:focus-visible\{outline:2px solid/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{\[data-tobi=stepper-control\] button\{transition:none/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=stepper-control\]\{background:Canvas/)
    expect(head).toMatch(/forced-colors:active\)\{\[data-tobi=stepper-control\]\{border-color:CanvasText/)
  })
})
