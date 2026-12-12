import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { Checkbox as Item, CheckboxGroup as Root } from './sdk/checkbox-cards'

// 시험을 먼저 쓰기 위한 자리: 내보내는 이름과 타입만 맞고, 그리는 것은 틀리다

export type CheckboxCardsProps<T extends string = string> = Parameters<typeof Root<T>>[0]

export function CheckboxCards<T extends string = string>(props: CheckboxCardsProps<T>): ReactElement {
  return <div>{typeof props.children === 'function' ? null : props.children}</div>
}

export type CheckboxCardProps = Omit<ComponentProps<typeof Item>, 'children'> & {
  children?: ReactNode
  description?: ReactNode
  glass?: boolean | Partial<GlassOptions>
}

export function CheckboxCard(props: CheckboxCardProps): ReactElement {
  return <div>{props.children}</div>
}
