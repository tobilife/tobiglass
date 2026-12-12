import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { PressOptions } from '../dom/press'
import type { Toggle as Item, ToggleGroup as Root } from './sdk/chip-group'

// 시험을 먼저 쓰기 위한 자리: 내보내는 이름과 타입만 맞고, 그리는 것은 틀리다

export type ChipGroupProps<T extends string = string> = Omit<Parameters<typeof Root<T>>[0], 'children'> & {
  name?: string
  children?: ReactNode
}

export function ChipGroup<T extends string = string>(props: ChipGroupProps<T>): ReactElement {
  return <div>{props.children}</div>
}

export type ChipProps = ComponentProps<typeof Item> & {
  glass?: Partial<GlassOptions>
  press?: boolean | Partial<PressOptions>
}

export function Chip(props: ChipProps): ReactElement {
  return <div>{typeof props.children === 'function' ? null : props.children}</div>
}
