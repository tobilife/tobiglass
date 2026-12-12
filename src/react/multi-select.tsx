import type { ComponentProps, CSSProperties, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { ComboboxContent as Content, ComboboxEmpty as Empty, ComboboxInput as Input, ComboboxItem as Item, ComboboxLabel as Label, ComboboxList as List, ComboboxProps } from './sdk/multi-select'

// 자리표시: 시험이 먼저 들어간다. 진짜 구현이 이 파일을 바꾼다 (모양도 동작도 아직 없다)

const plain = (children: unknown): ReactNode => (typeof children === 'function' ? null : (children as ReactNode))

export type MultiSelectProps = Omit<ComboboxProps<string, true>, 'multiple'>
export type MultiSelectLabelProps = ComponentProps<typeof Label>
export type MultiSelectInputProps = Omit<ComponentProps<typeof Input>, 'className' | 'style'> & {
  /** 바깥 우물에 붙는다. 나머지 속성은 입력 칸으로 간다. */
  className?: string
  /** 바깥 우물에 붙는다 (너비 같은 것). */
  style?: CSSProperties
  /** 알약 × 단추의 이름. 기본 "Remove <이름>". */
  removeLabel?: (label: string) => string
}
export type MultiSelectContentProps = ComponentProps<typeof Content> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
}
export type MultiSelectItemProps = ComponentProps<typeof Item<string>>

export function MultiSelect({ children }: MultiSelectProps): ReactElement {
  return <div>{children}</div>
}

export function MultiSelectLabel({ children }: MultiSelectLabelProps): ReactElement {
  return <span>{plain(children)}</span>
}

export function MultiSelectInput(_: MultiSelectInputProps): ReactElement {
  return <input />
}

export function MultiSelectContent({ children }: MultiSelectContentProps): ReactElement {
  return <div>{plain(children)}</div>
}

export function MultiSelectList({ children }: ComponentProps<typeof List>): ReactElement {
  return <div>{plain(children)}</div>
}

export function MultiSelectItem({ children }: MultiSelectItemProps): ReactElement {
  return <div>{plain(children)}</div>
}

export function MultiSelectEmpty({ children }: ComponentProps<typeof Empty>): ReactElement {
  return <div>{plain(children)}</div>
}
