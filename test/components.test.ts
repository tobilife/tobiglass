// @vitest-environment node
import { createElement as h, type ReactElement } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { shadowCss } from '../src/dom/skins/css'
import { lensSkin } from '../src/dom/skins/segmented'
import { SWITCH_CSS } from '../src/dom/skins/switch'
import { thumbSkin } from '../src/dom/skins/thumb'
import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from '../src/react/accordion'
import { Badge } from '../src/react/badge'
import { Button } from '../src/react/button'
import { Card, CardDescription, CardFooter, CardTitle } from '../src/react/card'
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, CarouselViewport } from '../src/react/carousel'
import { Checkbox } from '../src/react/checkbox'
import { Combobox, ComboboxInput, ComboboxLabel } from '../src/react/combobox'
import { DatePicker, DatePickerInput, DatePickerTrigger } from '../src/react/date-picker'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from '../src/react/dialog'
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from '../src/react/drawer'
import { Field, FieldDescription, FieldError, FieldLabel } from '../src/react/field'
import { useCountUp, usePress, useReveal, useTilt } from '../src/react/index'
import { Input } from '../src/react/input'
import { Kbd, KbdGroup } from '../src/react/kbd'
import { Menu, MenuCheckboxItem, MenuContent, MenuItem, MenuSeparator, MenuShortcut, MenuTrigger } from '../src/react/menu'
import { lightCss } from '../src/react/parts'
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '../src/react/popover'
import { Progress, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue } from '../src/react/progress'
import { Radio, RadioGroup } from '../src/react/radio-group'
import { SegmentedControl, SegmentedControlItem } from '../src/react/segmented-control'
import { Select, SelectContent, SelectItem, SelectTrigger } from '../src/react/select'
import { Slider } from '../src/react/slider'
import { Step, Stepper } from '../src/react/stepper'
import { Switch } from '../src/react/switch'
import { Tabs, TabsList, TabsPanel, TabsTab } from '../src/react/tabs'
import { TagInput } from '../src/react/tag-input'
import { Textarea } from '../src/react/textarea'
import { Toaster } from '../src/react/toast'
import { Toggle, ToggleGroup } from '../src/react/toggle'
import { Tooltip, TooltipContent, TooltipTrigger } from '../src/react/tooltip'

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

describe('template components on the server', () => {
  const head = (html: string): string => html.slice(0, html.indexOf('</head>'))

  it('share one token sheet and add each component sheet once', () => {
    const html = page(h(Toggle, null, 'A'), h(Badge, null, 'B'), h(Card, null, 'C'), h(Input, { 'aria-label': 'D' }), h(Toggle, null, 'E'))
    expect(head(html)).toContain('data-href="tobiglass-tokens tobiglass-toggle tobiglass-badge tobiglass-card tobiglass-input"')
    expect(head(html)).toContain(':where(:root){--tobi-ink:light-dark(')
    expect(head(html).match(/--tobi-ink:/g)).toHaveLength(1)
  })

  it('Toggle and ToggleGroup keep UI SDK pressed state and roving focus', () => {
    const html = page(h(ToggleGroup, { defaultValue: ['b'], 'aria-label': 'View' }, h(Toggle, { value: 'a', glass: { depth: 9 } }, 'A'), h(Toggle, { value: 'b' }, 'B')))
    expect(html).toMatch(/data-tobi="toggle-group"[^>]*role="group"/)
    expect(html).toMatch(/data-tobi="toggle"[^>]*tabindex="-1" aria-pressed="false"[^>]*>A</)
    expect(html).toMatch(/data-tobi="toggle"[^>]*tabindex="0" aria-pressed="true" data-pressed=""[^>]*>B</)
    expect(html).not.toMatch(/glass=|press=/)
  })

  it('Badge carries its tone; Card has its parts', () => {
    const html = page(h(Badge, { tone: 'success' }, 'Live'), h(Card, null, h(CardTitle, null, 'T'), h(CardDescription, null, 'D'), h(CardFooter, null, 'F')))
    expect(html).toContain('<span data-tobi="badge" data-tone="success">Live</span>')
    expect(html).toContain('<div data-tobi="card"><h3 data-tobi="card-title">T</h3><p data-tobi="card-description">D</p><div data-tobi="card-footer">F</div></div>')
  })

  it('Field links its label, input, description and error', () => {
    const html = page(h(Field, { name: 'email', invalid: true }, h(FieldLabel, null, 'Email'), h(Input, { type: 'email' }), h(FieldDescription, null, 'Work'), h(FieldError, null, 'Bad')), h(Textarea, { 'aria-label': 'Note' }))
    const id = /<input[^>]* id="([^"]+)"/.exec(html)?.[1]
    expect(html).toMatch(/data-tobi="field"/)
    expect(html).toContain(`for="${id}"`)
    expect(html).toMatch(/<input[^>]*data-tobi="input"[^>]*aria-describedby="[^"]*-description [^"]*-error"[^>]*aria-invalid="true"[^>]*name="email"/)
    expect(html).toMatch(/<textarea aria-label="Note" data-tobi="textarea"/)
  })

  it('RadioGroup renders radios with the glass box before the label', () => {
    const html = page(h(RadioGroup, { defaultValue: 'b', name: 'plan', 'aria-label': 'Plan' }, h(Radio, { value: 'a' }, 'A'), h(Radio, { value: 'b' }, 'B')))
    expect(html).toMatch(/data-tobi="radio-group"[^>]*role="radiogroup"/)
    expect(html).toMatch(/data-tobi="radio"[^>]*role="radio"[^>]*aria-checked="true"[^>]*><span class="box"><\/span>B</)
    expect(html).toMatch(/<input[^>]*type="radio"[^>]*name="plan" checked="" value="b"/)
  })

  it('Accordion puts the trigger in a heading and wraps the open panel', () => {
    const html = page(h(Accordion, { defaultValue: ['a'] }, h(AccordionItem, { value: 'a' }, h(AccordionTrigger, null, 'Q1'), h(AccordionPanel, null, 'A1')), h(AccordionItem, { value: 'b' }, h(AccordionTrigger, null, 'Q2'), h(AccordionPanel, null, 'A2'))))
    expect(html).toMatch(/<h3 data-slot="accordion-header"[^>]*><button[^>]*aria-expanded="true"[^>]*>Q1<span class="ic" aria-hidden="true">/)
    expect(html).toMatch(/role="region"[^>]*><div class="body">A1<\/div>/)
    expect(html).not.toContain('A2')
  })

  it('Dialog and Drawer render a backdrop and a labelled modal', () => {
    const dialog = page(h(Dialog, { defaultOpen: true }, h(DialogTrigger, null, 'Open'), h(DialogContent, null, h(DialogTitle, null, 'Title'), h(DialogDescription, null, 'Desc'), h(DialogFooter, null, h(DialogClose, null, 'Close')))))
    expect(dialog).toMatch(/data-tobi="dialog" data-slot="dialog-backdrop"/)
    expect(dialog).toMatch(/data-tobi="dialog" data-slot="dialog-content" role="dialog"[^>]*aria-labelledby="[^"]+-title" aria-modal="true"/)
    expect(dialog).toContain('<div data-tobi="dialog-footer"><button data-slot="dialog-close"')
    const drawer = page(h(Drawer, { defaultOpen: true }, h(DrawerTrigger, null, 'Open'), h(DrawerContent, null, h(DrawerTitle, null, 'Sheet'))))
    expect(drawer).toMatch(/data-tobi="drawer" data-slot="drawer-content" role="dialog"[^>]*><button aria-label="Resize" data-slot="drawer-handle"/)
    expect(page(h(Drawer, { defaultOpen: true }, h(DrawerContent, { handle: false }, 'x')))).not.toContain('data-slot="drawer-handle"')
  })

  it('Toaster renders an empty region with the shared toast skin', () => {
    const html = page(h(Toaster, null))
    expect(html).toContain('<section data-tobi="toaster" data-slot="toast-region" data-side="bottom" data-align="end"><ol data-slot="toast-list"></ol></section>')
    expect(head(html)).toContain('--toast-tint,rgb(30 30 40/.55)')
  })
})

describe('popup, form and status components on the server', () => {
  it('Select shows the chosen label, a chevron, checked options and a form value', () => {
    const html = page(h(Select, { defaultValue: 'b', name: 'role', defaultOpen: true }, h(SelectTrigger, { 'aria-label': 'Role' }), h(SelectContent, null, h(SelectItem, { value: 'a' }, 'A'), h(SelectItem, { value: 'b' }, 'B'))))
    expect(html).toMatch(/<button aria-label="Role" data-tobi="select" data-slot="select-trigger" role="combobox"[^>]*><span data-slot="select-value"[^>]*>B<\/span><svg/)
    expect(html).toMatch(/data-tobi="select-list" data-slot="select-content" role="listbox"/)
    expect(html).toMatch(/aria-selected="true" data-selected="">B<span data-slot="select-item-indicator"/)
    expect(html).not.toMatch(/aria-selected="false">A<span/)
    expect(html).toMatch(/name="role"[^>]*>b<\/textarea>/)
  })

  it('Menu and Popover render glass popups with UI SDK roles', () => {
    const menu = page(h(Menu, { defaultOpen: true }, h(MenuTrigger, null, 'Actions'), h(MenuContent, null, h(MenuItem, { value: 'a' }, 'Rename', h(MenuShortcut, null, 'R')), h(MenuSeparator), h(MenuCheckboxItem, { value: 'c', defaultChecked: true }, 'Pin'))))
    expect(menu).toMatch(/data-tobi="menu" data-slot="menu-content" role="menu"/)
    expect(menu).toMatch(/role="menuitemcheckbox"[^>]*aria-checked="true"[^>]*><span data-slot="menu-item-indicator" aria-hidden="true" data-checked=""><svg/)
    const popover = page(h(Popover, { defaultOpen: true }, h(PopoverTrigger, null, 'Share'), h(PopoverContent, null, h(PopoverTitle, null, 'Share it'))))
    expect(popover).toMatch(/data-tobi="popover" data-slot="popover-content" role="dialog"/)
    expect(popover.slice(0, popover.indexOf('</head>'))).toContain('--popup-tint,var(--tobi-panel)')
  })

  it('Tabs renders a tablist with the lens and the selected panel', () => {
    const html = page(h(Tabs, { defaultValue: 'b' }, h(TabsList, { 'aria-label': 'Sections' }, h(TabsTab, { value: 'a' }, 'One'), h(TabsTab, { value: 'b' }, 'Two')), h(TabsPanel, { value: 'a' }, 'First'), h(TabsPanel, { value: 'b' }, 'Second')))
    expect(html).toMatch(/data-tobi="tabs-list"[^>]*role="tablist"|role="tablist"[^>]*data-tobi="tabs-list"/)
    expect(html).toContain('<span class="lens" aria-hidden="true"></span>')
    expect(html).toMatch(/role="tab"[^>]*aria-selected="true"[^>]*>Two</)
    expect(html).toMatch(/data-tobi="tabs-panel"/)
    expect(html).toContain('Second')
    expect(html.slice(0, html.indexOf('</head>'))).toContain('[data-tobi=tabs-list] .lens:not([data-placed]){display:none}')
  })

  it('Tooltip renders a glass note tied to its trigger', () => {
    const html = page(h(Tooltip, { defaultOpen: true }, h(TooltipTrigger, null, 'Save'), h(TooltipContent, null, 'Saves the draft')))
    expect(html).toMatch(/data-tobi="tooltip"/)
    expect(html).toContain('Saves the draft')
    expect(html.slice(0, html.indexOf('</head>'))).toContain('[data-slot=tooltip-content][data-tobi=tooltip]')
  })

  it('Combobox renders a well input with the combobox role', () => {
    const html = page(h(Combobox, null, h(ComboboxLabel, null, 'Fruit'), h(ComboboxInput, { placeholder: 'Search' })))
    expect(html).toMatch(/data-tobi="combobox"/)
    expect(html).toMatch(/role="combobox"/)
    expect(html.slice(0, html.indexOf('</head>'))).toContain('[data-tobi=combobox-list]')
  })

  it('DatePicker renders a well input and a glass trigger with a calendar icon', () => {
    const html = page(h(DatePicker, { defaultValue: '2026-10-16' }, h(DatePickerInput, { 'aria-label': 'Due date' }), h(DatePickerTrigger)))
    expect(html).toMatch(/data-tobi="date-picker"/)
    expect(html).toMatch(/data-tobi="date-picker-input"/)
    expect(html).toMatch(/data-tobi="date-picker-trigger"[^>]*>|aria-haspopup="dialog"[^>]*data-tobi="date-picker-trigger"/)
    expect(html).toContain('<rect x="3.5" y="5"')
  })

  it('Carousel renders slides with named glass steps', () => {
    const html = page(h(Carousel, { 'aria-label': 'Featured' }, h(CarouselViewport, null, h(CarouselContent, null, h(CarouselItem, null, 'One'), h(CarouselItem, null, 'Two'))), h(CarouselPrevious), h(CarouselNext)))
    expect(html).toMatch(/data-tobi="carousel"/)
    expect(html).toContain('aria-label="Previous slide"')
    expect(html).toContain('aria-label="Next slide"')
    expect(html.match(/data-slot="carousel-item"/g)).toHaveLength(2)
  })

  it('TagInput renders tokens in a textbox and one hidden input per tag', () => {
    const html = page(h(TagInput, { defaultValue: ['design', 'research'], name: 'topics', 'aria-label': 'Topics', placeholder: 'Add a topic' }))
    expect(html).toMatch(/aria-label="Topics" data-tobi="tag-input" data-slot="token-input-editor" role="textbox"[^>]*aria-placeholder="Add a topic"/)
    expect(html.match(/data-token-type="tag"/g)).toHaveLength(2)
    expect(html).toContain('<input type="hidden" name="topics" value="design"/><input type="hidden" name="topics" value="research"/>')
  })

  it('Stepper marks done, current and upcoming steps; done steps are buttons only with onValueChange', () => {
    const steps = ['Cart', 'Ship', 'Pay'].map((label) => h(Step, { key: label, children: label }))
    const html = page(h(Stepper, { value: 1, onValueChange: () => {} }, ...steps))
    expect(html).toMatch(/<nav aria-label="Progress" data-tobi="stepper"><ol><li data-state="complete"><button type="button" class="step">/)
    expect(html).toMatch(/<li data-state="current"><span class="step" aria-current="step"><span class="n" aria-hidden="true">2<\/span>/)
    expect(html).toMatch(/<li data-state="upcoming"><span class="step">/)
    expect(page(h(Stepper, { value: 1, 'aria-label': 'Checkout' }, ...steps))).toMatch(/aria-label="Checkout"[^]*<li data-state="complete"><span class="step">/)
  })

  it('Kbd and Progress', () => {
    expect(page(h(KbdGroup, null, h(Kbd, null, 'Ctrl'), h(Kbd, null, 'K')))).toContain('<kbd data-tobi="kbd-group"><kbd data-tobi="kbd">Ctrl</kbd><kbd data-tobi="kbd">K</kbd></kbd>')
    const bar = page(h(Progress, { value: 40 }, h(ProgressLabel, null, 'Upload'), h(ProgressValue), h(ProgressTrack, null, h(ProgressIndicator))))
    expect(bar).toMatch(/data-tobi="progress" data-slot="progress" role="progressbar"[^>]*aria-valuenow="40"/)
    expect(bar).toContain('width:40%')
    const labelled = page(h(Progress, { value: 40 }, h(ProgressLabel, null, 'Upload'), h(ProgressValue)))
    expect(labelled.match(/data-slot="progress-track"/g)).toHaveLength(1)
    expect(labelled.indexOf('progress-value')).toBeLessThan(labelled.indexOf('progress-track'))
    const bare = page(h(Progress, { value: null, 'aria-label': 'Loading' }))
    expect(bare).toMatch(/data-indeterminate=""><div data-slot="progress-track" data-indeterminate=""><div data-slot="progress-indicator"/)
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
  it('drops a second trusted click in the same task and never a script click', async () => {
    const { clickEcho } = await import('../src/elements/shared')
    const echo = clickEcho()
    const trusted = { isTrusted: true } as Event
    const script = { isTrusted: false } as Event
    expect(echo(trusted)).toBe(false)
    expect(echo(script)).toBe(false)
    expect(echo(trusted)).toBe(true)
    await new Promise((resolve) => setTimeout(resolve))
    expect(echo(trusted)).toBe(false)
  })
})
