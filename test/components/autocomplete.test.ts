// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Autocomplete, AutocompleteContent, AutocompleteEmpty, AutocompleteInput, AutocompleteItem, AutocompleteLabel, AutocompleteList } from '../../src/react/autocomplete'
import { attrsOf, body, failOnReactWarnings, page, tagOf } from './helpers'

failOnReactWarnings()

const field = (props: Record<string, unknown> = {}) =>
  h(
    Autocomplete,
    { name: 'city', ...props },
    h(AutocompleteLabel, null, 'City'),
    h(AutocompleteInput, { placeholder: 'Type a city' }),
    h(AutocompleteContent, null, h(AutocompleteList, null, h(AutocompleteItem, { value: 'Lisbon' }, 'Lisbon'), h(AutocompleteItem, { value: 'Seoul' }, 'Seoul')), h(AutocompleteEmpty, null, 'No match')),
  )

describe('Autocomplete', () => {
  it('renders a text input with the combobox role that suggests from a list', () => {
    const html = body(field())
    expect(tagOf(html, 'data-tobi="autocomplete"')).toBe('input')
    const a = attrsOf(html, 'data-tobi="autocomplete"')
    expect(a.role).toBe('combobox')
    expect(a['aria-autocomplete']).toBe('list')
    expect(a['aria-expanded']).toBe('false')
    expect(a.placeholder).toBe('Type a city')
    // 브라우저 자동 완성이 제안 목록을 가리지 않게
    expect(a.autocomplete).toBe('off')
  })

  it('is the form control itself: the typed text submits under the name', () => {
    const a = attrsOf(body(field({ defaultValue: 'Atlantis' })), 'data-tobi="autocomplete"')
    expect(a.name).toBe('city')
    // 목록에 없는 글도 값이다 (콤보박스는 지운다)
    expect(a.value).toBe('Atlantis')
  })

  it('labels the input with a native label', () => {
    const html = body(field())
    expect(tagOf(html, 'data-tobi="autocomplete-label"')).toBe('label')
    const label = attrsOf(html, 'data-tobi="autocomplete-label"')
    expect(label.for).toBeTruthy()
    expect(label.for).toBe(attrsOf(html, 'data-tobi="autocomplete"').id)
  })

  it('leaves the suggestion list out of the server markup while the field is closed', () => {
    const html = body(field())
    expect(attrsOf(html, 'data-tobi="autocomplete"')['aria-expanded']).toBe('false')
    expect(html).not.toContain('role="listbox"')
    expect(html).not.toContain('Lisbon')
  })

  it('puts its stylesheet in the head once, with a glass list, 44 point rows, marked matches, and the motion, transparency and forced-colour fallbacks', () => {
    const html = page(field(), field({ name: 'other' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-autocomplete')).toHaveLength(1)
    // 칸은 오목한 우물
    expect(head).toMatch(/\[data-tobi=autocomplete\]\{[^}]*background:var\(--tobi-well\)/)
    // 목록은 유리판, 줄은 44pt
    expect(head).toMatch(/\[data-tobi=autocomplete-list\]\{[^}]*--glass-blur/)
    expect(head).toMatch(/\[data-tobi=autocomplete-list\] \[role=option\]\{min-height:44px/)
    expect(head).toMatch(/\[data-tobi=autocomplete-list\] mark\{[^}]*text-decoration:underline/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{\[data-tobi=autocomplete-list\]\{transition:opacity/)
    expect(head).toMatch(/prefers-reduced-transparency:reduce\)\{\[data-tobi=autocomplete\]\{background:Canvas/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*\[data-tobi=autocomplete-list\]\{border:1px solid CanvasText/)
    expect(head).toMatch(/forced-colors:active\)\{[^@]*\[data-highlighted\]\{background:Highlight/)
  })
})
