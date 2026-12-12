import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { PressOptions } from '../dom/press'
import type { DatePicker as Root } from './sdk/date-range-picker'

// 자리표시: 시험이 먼저 들어간다. 진짜 구현이 이 파일을 바꾼다 (모양도 동작도 아직 없다)

type RootProps = ComponentProps<typeof Root>

/** 미리 정한 범위 하나: 단추 글과 `[시작, 끝]` ISO 날짜. */
export type DateRangePreset = { label: string; value: [string, string] }

export type DateRangePickerProps = Omit<RootProps, 'mode' | 'children'> & {
  variant?: 'fields' | 'button'
  startLabel?: string
  endLabel?: string
  label?: string
  presets?: DateRangePreset[]
  previousLabel?: string
  nextLabel?: string
  glass?: Partial<GlassOptions>
  press?: boolean | Partial<PressOptions>
}

export function DateRangePicker(_props: DateRangePickerProps): ReactElement {
  return <div />
}
