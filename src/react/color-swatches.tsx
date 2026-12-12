import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { Radio, RadioGroup as Root } from './sdk/color-swatches'

// 시험을 먼저 쓰려고 둔 자리: 내보내는 이름과 타입만 진짜와 같다

export type ColorSwatchesProps<T extends string = string> = Parameters<typeof Root<T>>[0]

export function ColorSwatches<T extends string = string>(props: ColorSwatchesProps<T>): ReactElement {
  return <div>{props.children as ReactNode}</div>
}

export type ColorSwatchProps = Omit<ComponentProps<typeof Radio>, 'children' | 'aria-label'> & {
  label: string
  color?: string
}

export function ColorSwatch({ label }: ColorSwatchProps): ReactElement {
  return <span>{label}</span>
}
