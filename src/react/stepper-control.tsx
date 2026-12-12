import type { ComponentProps, ReactElement } from 'react'

import type { NumberInput as Root } from './sdk/stepper-control'

// 시험을 먼저 쓰려고 둔 자리: 내보내는 이름과 타입만 진짜와 같다

type RootProps = ComponentProps<typeof Root>

export type StepperControlProps = Omit<RootProps, 'children' | 'format' | 'locale' | 'wheel' | 'smallStep' | 'controller'> & {
  incrementLabel?: string
  decrementLabel?: string
  getValueLabel?: (value: number) => string
}

export function StepperControl({ incrementLabel = 'Increase' }: StepperControlProps): ReactElement {
  return <div>{incrementLabel}</div>
}
