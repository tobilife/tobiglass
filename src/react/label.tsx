import type { ComponentProps, ReactElement } from 'react'

import type { Label as Root } from './sdk/label'

// 시험을 먼저 쓰려고 둔 빈 껍데기: 진짜 구현이 들어오기 전까지 행동 시험은 실패한다

export type LabelProps = ComponentProps<typeof Root> & {
  /** 필수 칸 표시. 별표는 보이기만 하고, 읽는 프로그램은 `requiredLabel`을 읽는다. */
  required?: boolean
  /** 필수 표시 대신 읽는 말. 기본 "required". */
  requiredLabel?: string
}

export function Label(_props: LabelProps): ReactElement {
  return <span />
}
