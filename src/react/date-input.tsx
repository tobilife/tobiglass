import type { ComponentProps, ReactElement } from 'react'

import type { DateInput as Root } from './sdk/date-input'

// 자리표시: 시험이 먼저 들어간다. 진짜 구현이 이 파일을 바꾼다 (모양도 동작도 아직 없다)

export type DateInputProps = ComponentProps<typeof Root>

export function DateInput(_props: DateInputProps): ReactElement {
  return <div />
}
