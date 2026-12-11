import type { ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { PressOptions } from '../dom/press'
import { useGlass } from './use-glass'
import { useMergedRef } from './parts'
import { Button as Root, type ButtonProps as RootProps } from './sdk/button'

export type ButtonProps = RootProps & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
  /** 젤 같은 누름. 기본 켜짐, `false`면 끈다. */
  press?: boolean | Partial<PressOptions>
}

/**
 * 유리 버튼. 동작(꺼둠, 꺼둔 채 초점 받기, 진행 중 알림, `render`)은 UI SDK의 Button,
 * 유리와 누름은 `useGlass`. 크기·모서리·색은 평소처럼 className / style로 준다.
 */
export function Button({ glass, press = true, ref, ...props }: ButtonProps): ReactElement {
  const local = useGlass<HTMLButtonElement>(glass, press)
  const merged = useMergedRef(ref, local)
  return <Root {...props} ref={merged} />
}
