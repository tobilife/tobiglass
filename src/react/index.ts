import { createElement, forwardRef, useEffect, useRef, type ComponentPropsWithoutRef, type ElementType, type ReactElement, type Ref } from 'react'

import { attachGlass, type GlassHandle, type GlassOptions } from '../dom/glass'
import { attachPress, type PressOptions } from '../dom/press'

/**
 * 요소를 유리로 만드는 훅. 돌려받은 ref를 요소에 건다.
 * 옵션 객체는 매 렌더마다 새로 만들어도 된다: 값이 같으면 다시 그리지 않는다.
 */
export function useGlass<T extends HTMLElement = HTMLElement>(options: Partial<GlassOptions> = {}, press: boolean | Partial<PressOptions> = false) {
  const ref = useRef<T | null>(null)
  const handle = useRef<GlassHandle | null>(null)
  const serialized = JSON.stringify(options)
  const pressKey = JSON.stringify(press)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const glass = attachGlass(element, JSON.parse(serialized) as Partial<GlassOptions>)
    handle.current = glass
    return () => {
      glass.destroy()
      handle.current = null
    }
    // 옵션 변경은 아래 effect가 update()로 처리한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    handle.current?.update(JSON.parse(serialized) as Partial<GlassOptions>)
  }, [serialized])

  useEffect(() => {
    const element = ref.current
    const config = JSON.parse(pressKey) as boolean | Partial<PressOptions>
    if (!element || !config) return
    const pressHandle = attachPress(element, config === true ? {} : config)
    return () => pressHandle.destroy()
  }, [pressKey])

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
  const setRef = (node: HTMLElement | null) => {
    local.current = node
    if (typeof forwarded === 'function') forwarded(node)
    else if (forwarded) (forwarded as { current: HTMLElement | null }).current = node
  }
  return createElement(as ?? 'div', { ...rest, ref: setRef })
}

/**
 * `<Glass as="button" press>저장</Glass>` — 어떤 요소든 유리로.
 * 크기·모서리·색은 평소처럼 className / style로 준다.
 */
export const Glass = forwardRef(GlassInner) as <E extends ElementType = 'div'>(
  props: GlassProps<E> & { ref?: Ref<HTMLElement> },
) => ReactElement

export type { GlassHandle, GlassOptions, PressOptions }
