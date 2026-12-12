import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { Radio as Item, RadioGroup as Root } from './sdk/radio-cards'

// 시험을 먼저 쓰기 위한 자리: 내보내는 이름과 타입만 맞고, 그리는 것은 틀리다

export type RadioCardsProps<T extends string = string> = Parameters<typeof Root<T>>[0]

export function RadioCards<T extends string = string>(props: RadioCardsProps<T>): ReactElement {
  return <div>{typeof props.children === 'function' ? null : props.children}</div>
}

export type RadioCardProps = Omit<ComponentProps<typeof Item>, 'children'> & {
  children?: ReactNode
  description?: ReactNode
  glass?: boolean | Partial<GlassOptions>
}

export function RadioCard(props: RadioCardProps): ReactElement {
  return <div>{props.children}</div>
}
