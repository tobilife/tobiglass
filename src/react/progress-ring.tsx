import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { Progress as Root, ProgressValueState } from './sdk/progress-ring'

// 시험을 먼저 쓴다: 진짜 구현이 들어오기 전의 빈 껍데기 (같은 내보내기와 같은 속성 타입)

export type ProgressRingProps = Omit<ComponentProps<typeof Root>, 'children'> & {
  /** 고리 아래 보이는 이름. 없으면 `aria-label`로 이름을 준다. */
  label?: ReactNode
  /** 고리 지름(픽셀). 기본 40. */
  size?: number
  /** 가운데에 값("64%")을 쓴다. */
  showValue?: boolean
  /** 가운데 글자. 주면 값 대신 쓴다. 상태 함수도 된다. */
  children?: ReactNode | ((state: ProgressValueState) => ReactNode)
}

export function ProgressRing({ label }: ProgressRingProps): ReactElement {
  return <div>{label}</div>
}
