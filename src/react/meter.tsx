import type { ComponentProps, ReactElement } from 'react'

import { Meter as Root, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from './sdk/meter'

// 시험을 먼저 쓴다: 진짜 구현이 들어오기 전의 빈 껍데기 (같은 내보내기와 같은 속성 타입)

export type MeterProps = ComponentProps<typeof Root> & {
  /** 이보다 낮으면 낮은 칸. 기본 `min`. */
  low?: number
  /** 이보다 높으면 높은 칸. 기본 `max`. */
  high?: number
  /** 가장 좋은 값. 이 값이 든 칸이 좋은 칸이다. 기본 범위의 가운데. */
  optimum?: number
}

export function Meter({ children }: MeterProps): ReactElement {
  return <div>{typeof children === 'function' ? null : children}</div>
}

export { MeterIndicator, MeterLabel, MeterTrack, MeterValue }
