import type { ComponentProps, ReactElement } from 'react'

import type { NumberInput as Root, NumberInputControl as Control } from './sdk/number-field'

// 시험을 먼저 쓰려고 둔 자리표시: 타입은 진짜와 같고, 그리는 것은 일부러 틀리다. 구현이 이 파일을 바꾼다

type RootProps = ComponentProps<typeof Root>
type ControlProps = ComponentProps<typeof Control>

export type NumberFieldProps = Omit<RootProps, 'children'> &
  Pick<ControlProps, 'placeholder' | 'autoFocus' | 'aria-invalid'> & {
    /** + 단추의 이름. 기본 "Increase". */
    incrementLabel?: string
    /** − 단추의 이름. 기본 "Decrease". */
    decrementLabel?: string
  }

export function NumberField(_props: NumberFieldProps): ReactElement {
  return <div data-stub="number-field" />
}
