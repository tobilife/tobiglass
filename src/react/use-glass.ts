// glass.ts와 나눈 이유: 컴포넌트들은 훅만 쓴다. <Glass>까지 컴포넌트 청크에 끌려오지 않게 한다
import { useEffect, useRef, useState } from 'react'

import { attachGlass, type GlassHandle, type GlassOptions } from '../dom/glass'
import { attachPress, type PressHandle, type PressOptions } from '../dom/press'

/** `useGlass`가 돌려주는 ref. 요소의 `ref`에 걸고, 지금 붙은 요소는 `current`로 읽는다. */
export type GlassRef<T extends HTMLElement = HTMLElement> = ((node: T | null) => void) & { readonly current: T | null }

interface Bound<T extends HTMLElement> {
  element: T | null
  glass: GlassHandle | null
  press: PressHandle | null
  /** 지금 붙은 누름 설정 (직렬화) */
  pressKey: string
  /** 다음에 붙일 때 쓸 최신 옵션 (직렬화) */
  options: string
  wantPress: string
}

function bindPress(bound: Bound<HTMLElement>, key: string): void {
  bound.press?.destroy()
  bound.press = null
  bound.pressKey = key
  const config = JSON.parse(key) as boolean | Partial<PressOptions>
  if (bound.element && config) bound.press = attachPress(bound.element, config === true ? {} : config)
}

/**
 * 요소를 유리로 만드는 훅. 돌려받은 ref를 요소에 건다.
 * 옵션 객체는 매 렌더마다 새로 만들어도 된다: 값이 같으면 다시 그리지 않는다.
 * ref 콜백이라서 요소가 나중에 생기거나 다른 요소로 바뀌어도 따라 붙는다.
 */
export function useGlass<T extends HTMLElement = HTMLElement>(options: Partial<GlassOptions> = {}, press: boolean | Partial<PressOptions> = false): GlassRef<T> {
  const serialized = JSON.stringify(options)
  const pressKey = JSON.stringify(press)
  const bound = useRef<Bound<T>>({ element: null, glass: null, press: null, pressKey: 'false', options: serialized, wantPress: pressKey }).current
  // ref 콜백은 커밋 중에 effect보다 먼저 불린다: 붙일 때 쓸 최신 옵션을 렌더 중에 담아 둔다
  bound.options = serialized
  bound.wantPress = pressKey

  const [ref] = useState(() => {
    const callback = (node: T | null) => {
      if (node === bound.element) return
      bound.press?.destroy()
      bound.glass?.destroy()
      bound.press = null
      bound.glass = null
      bound.element = node
      if (!node) return
      bound.glass = attachGlass(node, JSON.parse(bound.options) as Partial<GlassOptions>)
      bindPress(bound, bound.wantPress)
    }
    Object.defineProperty(callback, 'current', { get: () => bound.element })
    return callback as GlassRef<T>
  })

  useEffect(() => {
    bound.glass?.update(JSON.parse(serialized) as Partial<GlassOptions>)
  }, [bound, serialized])

  useEffect(() => {
    if (bound.element && bound.pressKey !== pressKey) bindPress(bound, pressKey)
  }, [bound, pressKey])

  return ref
}
