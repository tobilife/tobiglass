import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { Calendar as Root } from './sdk/calendar'

// 자리표시: 시험이 먼저 들어간다. 진짜 구현이 이 파일을 바꾼다 (모양도 동작도 아직 없다)

type RootProps = ComponentProps<typeof Root>

export type CalendarProps = Omit<RootProps, 'children'> & {
  /** 주면 고른 날짜를 이 이름의 숨은 칸으로 폼에 보낸다. */
  name?: string
  /** 이전 달 단추의 이름. 기본 "Previous month". */
  previousLabel?: string
  /** 다음 달 단추의 이름. 기본 "Next month". */
  nextLabel?: string
  /** 유리판으로 그린다. 기본은 옅은 판. */
  glass?: boolean | Partial<GlassOptions>
}

export function Calendar(_props: CalendarProps): ReactElement {
  return <div />
}
