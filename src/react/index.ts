import { createElement, forwardRef, useEffect, useImperativeHandle, useRef, useState, type ComponentPropsWithoutRef, type ElementType, type ReactElement, type Ref } from 'react'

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

type GlassOwnProps<E extends ElementType> = {
  /** 그릴 요소. 기본 `div`. 네이티브 `button`, `a`를 쓰면 시맨틱과 접근성이 그대로 남는다. */
  as?: E
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
  /** 젤 같은 누름. */
  press?: boolean | Partial<PressOptions>
}

export type GlassProps<E extends ElementType = 'div'> = GlassOwnProps<E> & Omit<ComponentPropsWithoutRef<E>, keyof GlassOwnProps<E>>

function GlassInner<E extends ElementType = 'div'>(props: GlassProps<E>, forwarded: Ref<HTMLElement>): ReactElement {
  const { as, glass, press, ...rest } = props as GlassProps<ElementType>
  const local = useGlass<HTMLElement>(glass, press)
  // 요소의 ref는 안정된 local 하나로 둔다: 렌더마다 새 함수를 걸면 React가 떼고 다시 붙여 유리도 다시 만든다
  useImperativeHandle(forwarded, () => local.current as HTMLElement)
  return createElement(as ?? 'div', { ...rest, ref: local })
}

/**
 * `<Glass as="button" press>저장</Glass>` — 어떤 요소든 유리로.
 * 크기·모서리·색은 평소처럼 className / style로 준다.
 */
export const Glass = forwardRef(GlassInner) as <E extends ElementType = 'div'>(
  props: GlassProps<E> & { ref?: Ref<HTMLElement> },
) => ReactElement

export type { GlassHandle, GlassOptions, PressOptions }
