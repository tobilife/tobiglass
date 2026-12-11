import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { Meter as Root, MeterValueState } from './sdk/gauge'

// 시험을 먼저 쓴다: 진짜 구현이 들어오기 전의 빈 껍데기 (같은 내보내기와 같은 속성 타입)

export type GaugeProps = Omit<ComponentProps<typeof Root>, 'children'> & {
  /** 이보다 낮으면 낮은 칸. 기본 `min`. */
  low?: number
  /** 이보다 높으면 높은 칸. 기본 `max`. */
  high?: number
  /** 가장 좋은 값. 이 값이 든 칸이 좋은 칸이다. 기본 범위의 가운데. */
  optimum?: number
  /** 다이얼 아래 보이는 이름. 없으면 `aria-label`로 이름을 준다. */
  label?: ReactNode
  /** 다이얼 지름(픽셀). 기본 120. */
  size?: number
  /** 가운데 글자. 기본은 형식에 맞춘 값("72%"). 상태 함수도 된다. */
  children?: ReactNode | ((state: MeterValueState) => ReactNode)
}

export function Gauge({ label }: GaugeProps): ReactElement {
  return <div>{label}</div>
}
