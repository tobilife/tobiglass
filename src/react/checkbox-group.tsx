import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { Checkbox as Check, CheckboxGroup as Root } from './sdk/checkbox-group'

// 시험을 먼저 쓰기 위한 자리: 내보내는 이름과 타입만 맞고, 그리는 것은 틀리다

export type CheckboxGroupProps<T extends string = string> = Omit<Parameters<typeof Root<T>>[0], 'children'> & {
  label?: ReactNode
  description?: ReactNode
  selectAll?: ReactNode
  glass?: Partial<GlassOptions> | false
  children?: ReactNode
}

export function CheckboxGroup<T extends string = string>(props: CheckboxGroupProps<T>): ReactElement {
  return <div>{props.children}</div>
}

export type CheckboxGroupItemProps = Omit<ComponentProps<typeof Check>, 'children'> & {
  children?: ReactNode
  description?: ReactNode
}

export function CheckboxGroupItem(props: CheckboxGroupItemProps): ReactElement {
  return <div>{props.children}</div>
}
