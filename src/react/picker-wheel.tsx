import type { ComponentProps, ReactElement } from 'react'

import type { ListboxOptions } from './sdk/picker-wheel'

// 자리표시: 시험이 먼저 들어간다. 진짜 구현이 이 파일을 바꾼다 (모양도 동작도 아직 없다)

/** 바퀴의 한 줄: 값 그대로 보이는 글이거나, 값과 보이는 글. */
export type PickerWheelOption = string | { value: string; label?: string; disabled?: boolean }

type Single = Extract<ListboxOptions<string, false>, { multiple?: false }>

export type PickerWheelProps = Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange' | 'onSelect' | 'children'> &
  Pick<Single, 'value' | 'defaultValue' | 'onValueChange' | 'disabled' | 'readOnly' | 'required' | 'name' | 'form' | 'loop'> & {
    /** 줄들, 위에서 아래로. */
    options: readonly PickerWheelOption[]
  }

export function PickerWheel({ options }: PickerWheelProps): ReactElement {
  return <div>{options.map((o) => (typeof o === 'string' ? o : o.value)).join(' ')}</div>
}
