import { createElement, forwardRef, useImperativeHandle, type ComponentPropsWithoutRef, type ElementType, type ReactElement, type Ref } from 'react'

import type { GlassHandle, GlassOptions } from '../dom/glass'
import type { PressOptions } from '../dom/press'
import { useGlass } from './use-glass'

export { type GlassRef, useGlass } from './use-glass'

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
