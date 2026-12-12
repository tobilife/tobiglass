import type { ComponentProps, ReactElement } from 'react'

import type { TimeInput as Root } from './sdk/time-input'

// 자리표시: 시험이 먼저 들어간다. 진짜 구현이 이 파일을 바꾼다 (모양도 동작도 아직 없다)

export type TimeInputProps = ComponentProps<typeof Root>

export function TimeInput(_: TimeInputProps): ReactElement {
  return <div />
}
