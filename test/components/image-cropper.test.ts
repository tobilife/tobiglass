// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { ImageCropper } from '../../src/react/image-cropper'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const SRC = 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22300%22%2F%3E'
const crop = (props = {}) => body(h(ImageCropper, { src: SRC, alt: 'A red square', ...props }))
/** 서버 HTML의 속성 값은 &quot;로 감싼 따옴표를 쓴다 */
const unquote = (value: string | undefined): string => (value ?? '').replace(/&quot;/g, '"')

describe('ImageCropper', () => {
  it('is a named group, busy until the image loads', () => {
    const html = crop()
    const root = attrsOf(html, 'data-tobi="image-cropper"')
    expect(root.role).toBe('group')
    expect(root['aria-label']).toBe('Crop image')
    expect(root['aria-busy']).toBe('true')
    expect(root).toHaveProperty('data-loading')
    expect(attrsOf(crop({ 'aria-label': 'Profile photo' }), 'data-tobi="image-cropper"')['aria-label']).toBe('Profile photo')
    // aria-labelledby로 이름을 주면 기본 이름을 덧붙이지 않는다
    expect(attrsOf(crop({ 'aria-labelledby': 'heading' }), 'data-tobi="image-cropper"')).not.toHaveProperty('aria-label')
  })

  it('renders the image with its alt text inside a clipped viewport', () => {
    const html = crop()
    const img = attrsOf(html, 'data-tobi="image-cropper-image"')
    expect(html).toMatch(/<img[^>]*data-tobi="image-cropper-image"/)
    expect(img.alt).toBe('A red square')
    expect(img.src).toBe(SRC)
    expect(img.draggable).toBe('false')
    expect(attrsOf(html, 'data-tobi="image-cropper-viewport"').style).toMatch(/overflow:hidden/)
  })

  it('keeps the crop, a slider named Crop, hidden and out of the tab order until there is an image', () => {
    const html = crop()
    const sel = attrsOf(html, 'data-tobi="image-cropper-selection"')
    expect(sel.role).toBe('slider')
    expect(sel['aria-label']).toBe('Crop')
    expect(sel['aria-roledescription']).toBe('crop area')
    expect(sel).toHaveProperty('hidden')
    expect(sel).not.toHaveProperty('tabindex')
    // 삼분할 선은 선택 안에, 읽는 프로그램에는 숨긴다
    expect(html).toMatch(/data-tobi="image-cropper-selection"[^>]*>\s*<div[^>]*data-tobi="image-cropper-grid"/)
    expect(attrsOf(html, 'data-tobi="image-cropper-grid"')['aria-hidden']).toBe('true')
  })

  it('puts four named corner handles around the crop, and no edge handles', () => {
    const html = crop()
    expect(count(html, 'data-tobi="image-cropper-handle"')).toBe(4)
    const names = { nw: 'Top left corner', ne: 'Top right corner', se: 'Bottom right corner', sw: 'Bottom left corner' }
    for (const [position, name] of Object.entries(names)) {
      const handle = attrsOf(html, `data-position="${position}"`)
      expect(handle.role).toBe('slider')
      expect(handle['aria-label']).toBe(name)
      expect(handle['data-tobi']).toBe('image-cropper-handle')
      expect(handle).toHaveProperty('hidden')
    }
    expect(html).not.toContain('data-position="e"')
  })

  it('has a zoom range from 1 to maxZoom, disabled while loading, which zoom={false} leaves out', () => {
    const zoom = attrsOf(crop({ maxZoom: 4 }), 'data-tobi="image-cropper-zoom"')
    expect(zoom.type).toBe('range')
    expect(zoom['aria-label']).toBe('Zoom')
    expect(zoom.min).toBe('1')
    expect(zoom.max).toBe('4')
    expect(zoom).toHaveProperty('disabled')
    // 줄이기·키우기 그림은 꾸밈이다
    expect(attrsOf(crop(), 'data-tobi="image-cropper-out"')['aria-hidden']).toBe('true')
    expect(crop({ zoom: false })).not.toContain('data-tobi="image-cropper-zoom"')
  })

  it('submits the crop as JSON under its name, empty until the image loads', () => {
    expect(crop()).not.toContain('type="hidden"')
    const empty = attrsOf(crop({ name: 'cover' }), 'data-tobi="image-cropper-value"')
    expect(empty.type).toBe('hidden')
    expect(empty.name).toBe('cover')
    expect(empty.value).toBe('')
    const given = attrsOf(crop({ name: 'cover', defaultCrop: { x: 10, y: 20, width: 100, height: 50 } }), 'data-tobi="image-cropper-value"')
    expect(JSON.parse(unquote(given.value))).toEqual({ x: 10, y: 20, width: 100, height: 50, rotation: 0, flipX: false, flipY: false })
    const controlled = attrsOf(crop({ name: 'cover', crop: { x: 1, y: 2, width: 3, height: 4, rotation: 90 } }), 'data-tobi="image-cropper-value"')
    expect(JSON.parse(unquote(controlled.value))).toMatchObject({ x: 1, y: 2, width: 3, height: 4, rotation: 90 })
  })

  it('disables the field, the zoom and the crop together', () => {
    const html = crop({ name: 'cover', disabled: true })
    expect(attrsOf(html, 'data-tobi="image-cropper-value"')).toHaveProperty('disabled')
    expect(attrsOf(html, 'data-tobi="image-cropper"')).toHaveProperty('data-disabled')
    expect(attrsOf(html, 'data-tobi="image-cropper-selection"')['aria-disabled']).toBe('true')
  })

  it('marks a round crop', () => {
    expect(attrsOf(crop({ shape: 'circle' }), 'data-tobi="image-cropper-selection"')['data-shape']).toBe('circle')
  })

  it('ships 44 point handles, focus rings, a grid shown only while dragging, reduced motion, transparency and forced colours', () => {
    const head = page(h(ImageCropper, { src: SRC, alt: 'x' }))
    const H = '\\[data-tobi=image-cropper-handle\\]'
    const S = '\\[data-tobi=image-cropper-selection\\]'
    const G = '\\[data-tobi=image-cropper-grid\\]'
    // 보이는 렌즈는 24px, 누름 영역은 ::before로 44px
    expect(head).toMatch(new RegExp(`${H}\\{[^}]*width:24px`))
    expect(head).toMatch(new RegExp(`${H}::before\\{[^}]*inset:-10px`))
    expect(head).toMatch(new RegExp(`${H}:focus-visible\\{outline:2px solid`))
    expect(head).toMatch(new RegExp(`${S}:focus-visible\\{outline:2px solid`))
    expect(head).toMatch(new RegExp(`${G}\\{opacity:0`))
    expect(head).toMatch(new RegExp(`${G}\\[data-dragging\\]\\{opacity:1`))
    // 유리 손잡이: --glass-* 로 렌즈를 맞춘다
    expect(head).toMatch(new RegExp(`${H}\\{[^}]*--glass-bevel:`))
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^@]*transition:none/)
    expect(head).toMatch(new RegExp(`prefers-reduced-transparency:reduce\\)\\{[^@]*${S}\\{box-shadow:`))
    expect(head).toMatch(new RegExp(`forced-colors:active\\)\\{[^@]*${S}\\{[^}]*border:2px solid Highlight`))
    expect(head).toMatch(new RegExp(`forced-colors:active\\)\\{[^@]*${S}\\{[^}]*box-shadow:none`))
    expect(head).toContain('--tobi-accent')
  })
})
