// @vitest-environment node
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// 부착과 해제만 센다: DOM 없이 ref 콜백의 동작을 본다
const calls = vi.hoisted(() => [] as string[])
vi.mock('../src/dom/glass', () => ({
  attachGlass: (element: { id: string }, options: unknown) => {
    calls.push(`glass+${element.id}:${JSON.stringify(options)}`)
    return { update: (o: unknown) => calls.push(`update:${JSON.stringify(o)}`), destroy: () => calls.push(`glass-${element.id}`) }
  },
}))
vi.mock('../src/dom/press', () => ({
  attachPress: (element: { id: string }) => {
    calls.push(`press+${element.id}`)
    return { destroy: () => calls.push(`press-${element.id}`) }
  },
}))

const { useGlass } = await import('../src/react/index')

type Ref = ReturnType<typeof useGlass>
function capture(options = {}, press: boolean = false): Ref {
  let ref: Ref | null = null
  function Probe() {
    ref = useGlass(options, press)
    return null
  }
  renderToString(createElement(Probe))
  return ref!
}

const el = (id: string) => ({ id }) as unknown as HTMLElement

describe('useGlass', () => {
  beforeEach(() => {
    calls.length = 0
  })

  it('attaches when the element arrives after mount', () => {
    const ref = capture({ depth: 30 })
    expect(calls).toEqual([])
    expect(ref.current).toBe(null)
    const a = el('a')
    ref(a)
    expect(ref.current).toBe(a)
    expect(calls).toEqual(['glass+a:{"depth":30}'])
  })

  it('moves to a new element and lets go of the old one', () => {
    const ref = capture({}, true)
    ref(el('a'))
    ref(el('b'))
    ref(null)
    expect(calls).toEqual(['glass+a:{}', 'press+a', 'press-a', 'glass-a', 'glass+b:{}', 'press+b', 'press-b', 'glass-b'])
    expect(ref.current).toBe(null)
  })

  it('ignores the same element twice', () => {
    const ref = capture()
    const a = el('a')
    ref(a)
    ref(a)
    expect(calls).toEqual(['glass+a:{}'])
  })
})
