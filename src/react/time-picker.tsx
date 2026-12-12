import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'

// 자리표시: 시험이 먼저 들어간다. 진짜 구현이 이 파일을 바꾼다 (모양도 동작도 아직 없다)

export type TimePickerProps = Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange' | 'children' | 'placeholder'> & {
  /** 고른 시각 `"14:30"`, 없으면 null. 주면 제어된다. */
  value?: string | null
  /** 처음 시각. 폼을 되돌리면 이리로 간다. */
  defaultValue?: string | null
  /** 목록에서 시각을 고를 때. */
  onValueChange?: (value: string) => void
  /** 목록의 간격(분). 기본 30. */
  step?: number
  /** 목록의 첫 시각. 기본 `"00:00"`. */
  min?: string
  /** 목록의 마지막 시각(넘지 않는다). 기본 `"23:59"`. */
  max?: string
  /** 12시간제나 24시간제. 기본은 언어를 따른다. */
  hourCycle?: 12 | 24
  /** 시각을 쓰는 언어. 기본은 페이지의 `lang`. */
  locale?: string
  /** 폼에 보낼 이름. */
  name?: string
  /** 칸이 `<form>` 밖에 있을 때 그 폼의 id. */
  form?: string
  disabled?: boolean
  /** 아무것도 고르지 않았을 때 칸의 글. 기본 "Choose a time". */
  placeholder?: string
  /** 목록 판의 유리 옵션. */
  glass?: Partial<GlassOptions>
}

export function TimePicker({ placeholder }: TimePickerProps): ReactElement {
  return <div>{placeholder}</div>
}
