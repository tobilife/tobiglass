import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { ListboxGroup as Group, ListboxGroupLabel as GroupLabel, ListboxItem as Item, ListboxProps as RootProps, ListboxSeparator as Separator } from './sdk/listbox'

// 자리표시: 시험이 먼저 들어간다. 진짜 구현이 이 파일을 바꾼다 (모양도 동작도 아직 없다)

export type ListboxProps<T = string, Multiple extends boolean | undefined = false> = RootProps<T, Multiple> & {
  /** 유리판으로 그린다. 기본은 오목한 우물. */
  glass?: boolean | Partial<GlassOptions>
}

export type ListboxItemProps<T = string> = Parameters<typeof Item<T>>[0]

const plain = (children: unknown): ReactNode => (typeof children === 'function' ? null : (children as ReactNode))

export function Listbox<T = string, Multiple extends boolean | undefined = false>(props: ListboxProps<T, Multiple>): ReactElement {
  return <div>{plain(props.children)}</div>
}

export function ListboxItem<T = string>(props: ListboxItemProps<T>): ReactElement {
  return <div>{plain(props.children)}</div>
}

export function ListboxGroup({ children }: ComponentProps<typeof Group>): ReactElement {
  return <div>{plain(children)}</div>
}

export function ListboxGroupLabel({ children }: ComponentProps<typeof GroupLabel>): ReactElement {
  return <div>{plain(children)}</div>
}

export function ListboxSeparator(_: ComponentProps<typeof Separator>): ReactElement {
  return <div />
}
