import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { DialogProps, DialogTrigger } from './sdk/lightbox'

// 자리표시: 시험이 먼저 실패하도록 타입만 맞춘다. 실제 구현이 이 파일을 바꾼다

export interface LightboxImage {
  src: string
  alt: string
  srcSet?: string
  width?: number
  height?: number
  caption?: ReactNode
}

export type LightboxProps = Omit<DialogProps, 'children'> & {
  images: readonly LightboxImage[]
  index?: number
  defaultIndex?: number
  onIndexChange?: (index: number) => void
  loop?: boolean
  label?: string
  closeLabel?: string
  previousLabel?: string
  nextLabel?: string
  formatCounter?: (index: number, count: number) => string
  glass?: Partial<GlassOptions>
  children?: ReactNode
}

export function Lightbox({ children }: LightboxProps): ReactElement {
  return <div>{children}</div>
}

export type LightboxTriggerProps = ComponentProps<typeof DialogTrigger> & {
  index?: number
}

export function LightboxTrigger(_props: LightboxTriggerProps): ReactElement {
  return <div />
}
