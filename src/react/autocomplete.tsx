import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { Autocomplete as Root, AutocompleteContent as Content, AutocompleteEmpty as Empty, AutocompleteInput as Input, AutocompleteItem as Item, AutocompleteLabel as Label, AutocompleteList as List } from './sdk/autocomplete'

// 자리표시: 시험이 먼저 들어간다. 진짜 구현이 이 파일을 바꾼다 (모양도 동작도 아직 없다)

const plain = (children: unknown): ReactNode => (typeof children === 'function' ? null : (children as ReactNode))

export type AutocompleteLabelProps = ComponentProps<typeof Label>
export type AutocompleteInputProps = ComponentProps<typeof Input>
export type AutocompleteContentProps = ComponentProps<typeof Content> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
}
export type AutocompleteItemProps = ComponentProps<typeof Item>

export function Autocomplete({ children }: ComponentProps<typeof Root>): ReactElement {
  return <div>{children}</div>
}

export function AutocompleteLabel({ children }: AutocompleteLabelProps): ReactElement {
  return <span>{plain(children)}</span>
}

export function AutocompleteInput(_: AutocompleteInputProps): ReactElement {
  return <input />
}

export function AutocompleteContent({ children }: AutocompleteContentProps): ReactElement {
  return <div>{plain(children)}</div>
}

export function AutocompleteList({ children }: ComponentProps<typeof List>): ReactElement {
  return <div>{plain(children)}</div>
}

export function AutocompleteItem({ children }: AutocompleteItemProps): ReactElement {
  return <div>{plain(children)}</div>
}

export function AutocompleteEmpty({ children }: ComponentProps<typeof Empty>): ReactElement {
  return <div>{plain(children)}</div>
}
