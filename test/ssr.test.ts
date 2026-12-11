// @vitest-environment node
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

describe('server rendering (no DOM)', () => {
  it('every entry point imports without touching the DOM', async () => {
    expect(typeof document).toBe('undefined')
    const core = await import('../src/index')
    await import('../src/auto')
    const elements = await import('../src/elements/index')
    await import('../src/global')
    // WebGL 경로도 DOM 없이 불러와져야 한다 (쓸 수 없다고만 답한다)
    expect((await import('../src/webgl/index')).supported()).toBe(false)
    for (const entry of [import('../src/react/index'), import('../src/react/switch'), import('../src/react/slider'), import('../src/react/checkbox'), import('../src/react/segmented-control'), import('../src/react/button'), import('../src/react/toggle'), import('../src/react/badge'), import('../src/react/card'), import('../src/react/field'), import('../src/react/input'), import('../src/react/textarea'), import('../src/react/radio-group'), import('../src/react/accordion'), import('../src/react/dialog'), import('../src/react/drawer'), import('../src/react/toast'), import('../src/react/select'), import('../src/react/tag-input'), import('../src/react/stepper'), import('../src/react/kbd'), import('../src/react/menu'), import('../src/react/popover'), import('../src/react/progress'), import('../src/react/tabs'), import('../src/react/tooltip'), import('../src/react/combobox'), import('../src/react/date-picker'), import('../src/react/carousel')]) {
      expect(Object.keys(await entry).length).toBeGreaterThan(0)
    }
    expect(typeof elements.TobiSwitch).toBe('function')
    expect(core.supportsRefraction()).toBe(false)
    expect(core.supportsBackdropFilter()).toBe(false)
    expect(core.prefersReducedMotion()).toBe(false)
  })

  it('attachGlass and attachPress are inert', async () => {
    const { attachGlass, attachPress, observeGlass } = await import('../src/index')
    const handle = attachGlass({} as HTMLElement)
    expect(handle.mode).toBe('off')
    expect(() => {
      handle.update({ depth: 3 })
      handle.refresh()
      handle.destroy()
      attachPress({} as HTMLElement).destroy()
      observeGlass(undefined as unknown as Document)()
    }).not.toThrow()
  })

  it('<Glass> renders its element and passes props through', async () => {
    const { Glass } = await import('../src/react/index')
    const html = renderToString(createElement(Glass, { as: 'button', press: true, glass: { depth: 30 }, className: 'btn', type: 'button' }, 'Save'))
    expect(html).toBe('<button class="btn" type="button">Save</button>')
    expect(renderToString(createElement(Glass, null, 'x'))).toBe('<div>x</div>')
  })
})
