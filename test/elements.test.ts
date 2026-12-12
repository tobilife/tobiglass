// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { DISCLOSURE_CSS } from '../src/dom/skins/disclosure'
import { LISTBOX_CSS } from '../src/dom/skins/listbox'
import { RADIO_GROUP_CSS } from '../src/dom/skins/radio'
import { takeProperties } from '../src/elements/control'
import { CONTROL_TAGS } from '../src/elements/load'
import { stepIndex, typeahead } from '../src/elements/roving'

const dir = new URL('../src/elements/', import.meta.url)
/** 파일들이 `define('…')`하는 태그. */
const defined = (files: string[]): string[] => files.flatMap((file) => [...readFileSync(new URL(file, dir), 'utf8').matchAll(/define\('([a-z-]+)'/g)].map((m) => m[1] ?? ''))

describe('late controls (no DOM)', () => {
  it('import and register nothing without a DOM', async () => {
    expect(typeof document).toBe('undefined')
    const all = await import('../src/elements/index')
    for (const name of ['TobiRadioGroup', 'TobiRadio', 'TobiListbox', 'TobiDisclosure'] as const) expect(typeof all[name], name).toBe('function')
    const { loadControls } = await import('../src/global')
    await expect(loadControls()).rejects.toThrow()
    // 실패를 붙잡아 두지 않는다: 다음 부름도 다시 시도해 다시 실패한다
    await expect(loadControls()).rejects.toThrow()
    // 컨트롤 전역 파일이 유리 엔진 대신 쓰는 얇은 파일도 DOM 없이 불러와지고, 엔진이 없으면 유리 없이 답한다
    const shim = await import('../src/elements/from-global')
    expect(shim.attachGlass({} as HTMLElement).mode).toBe('off')
    expect(shim.prefersReducedMotion()).toBe(false)
    let ran = false
    shim.batchGlass(() => (ran = true))
    expect(ran).toBe(true)
  })

  it('keeps values a script set before the element was defined, and puts them back once', () => {
    class Field {
      seen: string[] = []
      get value(): string {
        return this.seen.join(',')
      }
      set value(v: string) {
        this.seen.push(v)
      }
    }
    const field = new Field()
    // 정의 전에는 접근자가 없어 요소 자신의 속성이 된다
    Object.defineProperty(field, 'value', { value: 'b', writable: true, configurable: true, enumerable: true })
    const restore = takeProperties(field as unknown as HTMLElement, ['value', 'name'])
    expect(field.value).toBe('')
    restore()
    restore()
    expect(field.seen).toEqual(['b'])
  })

  it('the loader knows every tag that controls.ts defines, and the global bundle defines none of them', () => {
    const core = readFileSync(new URL('core.ts', dir), 'utf8')
    const coreFiles = [...core.matchAll(/from '\.\/([a-z-]+)'/g)].map((m) => `${m[1]}.ts`)
    expect(defined(['controls.ts']).sort()).toEqual([...CONTROL_TAGS].sort())
    for (const tag of defined(coreFiles)) expect(CONTROL_TAGS as readonly string[]).not.toContain(tag)
    // tobiglass/elements/<이름> 진입점들이 함께 모든 컨트롤을 정의한다
    const one = readdirSync(dir).filter((file) => file.startsWith('define-'))
    expect(defined(one).sort()).toEqual([...CONTROL_TAGS].sort())
    // 그 밖의 파일은 정의하지 않는다: 요소 파일은 모듈 빌드에서 공유 청크가 되고, 청크의 정의는 번들러가 버릴 수 있다
    const elementFiles = readdirSync(dir).filter((file) => readFileSync(new URL(file, dir), 'utf8').includes("define('"))
    expect(elementFiles.filter((file) => !coreFiles.includes(file) && !one.includes(file) && file !== 'controls.ts').sort()).toEqual([])
  })

  it('the global entry loads the core elements only', () => {
    const global = readFileSync(new URL('../src/global.ts', import.meta.url), 'utf8')
    expect(global).not.toMatch(/elements\/(index|controls|radio-group|listbox|disclosure|define-[a-z-]+)'/)
  })
})

describe('stepIndex', () => {
  it('moves, wraps and honours Home and End', () => {
    expect(stepIndex('ArrowDown', 0, 3)).toBe(1)
    expect(stepIndex('ArrowDown', 2, 3)).toBe(0)
    expect(stepIndex('ArrowUp', 0, 3)).toBe(2)
    expect(stepIndex('Home', 2, 3)).toBe(0)
    expect(stepIndex('End', 0, 3)).toBe(2)
    expect(stepIndex('Enter', 0, 3)).toBe(-1)
    expect(stepIndex('ArrowDown', 0, 0)).toBe(-1)
  })

  it('flips left and right in right-to-left text', () => {
    expect(stepIndex('ArrowRight', 1, 3)).toBe(2)
    expect(stepIndex('ArrowRight', 1, 3, { rtl: true })).toBe(0)
    expect(stepIndex('ArrowLeft', 1, 3, { rtl: true })).toBe(2)
  })

  it('keeps to one axis, stops at the ends without wrap, and starts from nothing', () => {
    expect(stepIndex('ArrowRight', 0, 3, { orientation: 'vertical' })).toBe(-1)
    expect(stepIndex('ArrowDown', 0, 3, { orientation: 'horizontal' })).toBe(-1)
    expect(stepIndex('ArrowDown', 2, 3, { wrap: false })).toBe(2)
    expect(stepIndex('ArrowUp', 0, 3, { wrap: false })).toBe(0)
    expect(stepIndex('Home', 2, 3, { ends: false })).toBe(-1)
    expect(stepIndex('ArrowDown', -1, 3)).toBe(0)
    expect(stepIndex('ArrowUp', -1, 3)).toBe(2)
  })
})

describe('typeahead', () => {
  const labels = ['Apple', 'Banana', 'Blueberry', 'Cherry', 'blackcurrant']

  it('finds by first letter, case-insensitive, and cycles on repeats', () => {
    const find = typeahead()
    expect(find('b', labels, 0, 0)).toBe(1)
    expect(find('b', labels, 1, 100)).toBe(2)
    expect(find('b', labels, 2, 200)).toBe(4)
    expect(find('b', labels, 4, 300)).toBe(1)
  })

  it('reads a quick run of letters as a word, and starts over after a pause', () => {
    const find = typeahead()
    expect(find('b', labels, 0, 0)).toBe(1)
    expect(find('l', labels, 1, 100)).toBe(2)
    expect(find('a', labels, 2, 200)).toBe(4)
    expect(find('c', labels, 4, 2000)).toBe(3)
  })

  it('ignores Space, named keys and misses', () => {
    const find = typeahead()
    expect(find(' ', labels, 0, 0)).toBe(-1)
    expect(find('Enter', labels, 0, 0)).toBe(-1)
    expect(find('z', labels, 0, 0)).toBe(-1)
  })
})

describe('skins', () => {
  for (const [name, css] of Object.entries({ RADIO_GROUP_CSS, LISTBOX_CSS, DISCLOSURE_CSS }))
    it(`${name} follows the theme rules`, () => {
      expect(css).not.toMatch(/prefers-color-scheme/)
      if (name !== 'RADIO_GROUP_CSS') {
        expect(css).toMatch(/prefers-reduced-motion:reduce/)
        expect(css).toMatch(/forced-colors:active/)
      }
    })

  it('the listbox glass panel falls back to a solid surface when transparency is reduced', () => {
    expect(LISTBOX_CSS).toMatch(/prefers-reduced-transparency:reduce/)
  })
})
