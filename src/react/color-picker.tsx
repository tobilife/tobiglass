import type { ComponentProps, ReactElement } from 'react'

import type { ColorPicker as Root } from './sdk/color-picker'

// 시험을 먼저 쓰려고 둔 자리: 내보내는 이름과 타입만 진짜와 같다

type RootProps = ComponentProps<typeof Root>

export type ColorPickerProps = Omit<RootProps, 'children'> & {
  alpha?: boolean
  swatches?: string[]
  inputLabel?: string
  eyeDropperLabel?: string
  swatchesLabel?: string
}

export function ColorPicker({ inputLabel = 'Color value' }: ColorPickerProps): ReactElement {
  return <div>{inputLabel}</div>
}
