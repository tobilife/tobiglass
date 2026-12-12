// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { FileDrop, type FileDropProps } from '../../src/react/file-drop'
import { attrsOf, body, count, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const drop = (props: Partial<FileDropProps> = {}) => h(FileDrop, { name: 'files', multiple: true, accept: 'image/*,.pdf', hint: 'Images or PDFs, up to 2 kB', ...props })

describe('FileDrop', () => {
  it('renders a real, hidden file input that carries the name, accept and multiple for the form', () => {
    const html = body(drop())
    const input = attrsOf(html, 'type="file"')
    expect(input).toMatchObject({ name: 'files', accept: 'image/*,.pdf', 'aria-hidden': 'true', tabindex: '-1' })
    expect('multiple' in input).toBe(true)
    expect(count(html, 'type="file"')).toBe(1)
  })

  it('offers a real button inside the drop zone, described by the hint', () => {
    const html = body(drop())
    expect(tagOf(html, 'data-tobi="file-drop-button"')).toBe('button')
    const button = attrsOf(html, 'data-tobi="file-drop-button"')
    expect(button.type).toBe('button')
    expect(html).toMatch(/data-tobi="file-drop-button"[^>]*>Choose files<\/button>/)
    expect(html).toContain('Drop files here, or')
    const hint = attrsOf(html, 'data-tobi="file-drop-hint"')
    expect(hint.id).toBeTruthy()
    expect(button['aria-describedby']).toBe(hint.id)
    // 버튼은 자리 안에 있다: 자리 자체는 역할도 탭 자리도 없다
    const zone = attrsOf(html, 'data-tobi="file-drop-zone"')
    expect(zone.role).toBeUndefined()
    expect(zone.tabindex).toBeUndefined()
    expect(html.indexOf('data-tobi="file-drop-zone"')).toBeLessThan(html.indexOf('data-tobi="file-drop-button"'))
  })

  it('speaks of one file without multiple, takes your own words, and drops the description without a hint', () => {
    const html = body(drop({ multiple: false, hint: undefined }))
    expect(html).toMatch(/data-tobi="file-drop-button"[^>]*>Choose a file<\/button>/)
    expect(html).toContain('Drop a file here, or')
    expect(attrsOf(html, 'data-tobi="file-drop-button"')['aria-describedby']).toBeUndefined()
    expect('multiple' in attrsOf(html, 'type="file"')).toBe(false)
    const own = body(drop({ prompt: 'Drag photos in, or', button: 'Browse' }))
    expect(own).toMatch(/data-tobi="file-drop-button"[^>]*>Browse<\/button>/)
    expect(own).toContain('Drag photos in, or')
  })

  it('starts with an empty file list and no rejection messages', () => {
    const html = body(drop())
    expect(attrsOf(html, 'data-tobi="file-drop-list"').role).toBe('list')
    expect(html).not.toContain('role="listitem"')
    expect(html).not.toContain('data-tobi="file-drop-errors"')
    expect(attrsOf(html, 'data-tobi="file-drop-zone"')['data-dragging']).toBeUndefined()
  })

  it('puts its stylesheet in the head once, with drag states, 44 point targets, and the motion, transparency and forced-colour fallbacks', () => {
    const html = page(drop(), drop({ name: 'b' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-file-drop')).toHaveLength(1)
    expect(head).toMatch(/\[data-tobi=file-drop-zone\]\{[^}]*border:2px dashed/)
    expect(head).toMatch(/\[data-tobi=file-drop-zone\]\[data-dragging\]\{border-style:solid;border-color:var\(--tobi-accent\)/)
    expect(head).toMatch(/\[data-tobi=file-drop-zone\]\[data-drag-reject\]\{border-color:var\(--tobi-danger\)/)
    expect(head).toMatch(/\[data-tobi=file-drop-button\]\{min-height:44px/)
    expect(head).toMatch(/\[data-tobi=file-drop-remove\]::before\{[^}]*inset:-8px/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{\[data-tobi=file-drop-zone\]\{transition:none\}/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=file-drop-zone\],\[data-tobi=file-drop-item\]\{background:Canvas/)
    expect(head).toMatch(/forced-colors:active\)\{\[data-tobi=file-drop-zone\]\{border-color:CanvasText\}\[data-tobi=file-drop-zone\]\[data-dragging\]\{border-color:Highlight/)
  })
})
