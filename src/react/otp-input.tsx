import type { ComponentProps, ReactElement } from 'react'

import type { OTPInput as Root } from './sdk/otp-input'

// 시험을 먼저 쓰려고 둔 자리표시: 타입은 진짜와 같고, 그리는 것은 일부러 틀리다. 구현이 이 파일을 바꾼다

type RootProps = ComponentProps<typeof Root>

export type OTPInputProps = Omit<RootProps, 'children'> & {
  /** 칸 묶음의 크기들, 예: `[3, 3]`. 묶음 사이에 줄표를 그린다. 주면 칸 수(`maxLength`)는 그 합이다. */
  groups?: readonly number[]
}

export function OTPInput(_props: OTPInputProps): ReactElement {
  return <div data-stub="otp-input" />
}
