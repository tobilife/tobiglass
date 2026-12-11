import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { DialogProps, DialogTrigger } from './sdk/share-sheet'

// 자리표시: 시험이 먼저 실패하도록 타입만 맞춘다. 실제 구현이 이 파일을 바꾼다

export interface ShareSheetData {
  url: string
  title?: string
  text?: string
}

export interface ShareTarget {
  label: string
  icon?: ReactNode
  href?: string | ((data: ShareSheetData) => string)
  onSelect?: (data: ShareSheetData) => void
}

export type ShareSheetProps = Omit<DialogProps, 'children'> &
  ShareSheetData & {
    targets?: readonly ShareTarget[]
    native?: boolean
    label?: string
    copyLabel?: string
    copiedLabel?: string
    closeLabel?: string
    onCopy?: (url: string) => void
    glass?: Partial<GlassOptions>
    children?: ReactNode
  }

export function ShareSheet({ children }: ShareSheetProps): ReactElement {
  return <div>{children}</div>
}

export type ShareSheetTriggerProps = ComponentProps<typeof DialogTrigger>

export function ShareSheetTrigger(_props: ShareSheetTriggerProps): ReactElement {
  return <span />
}
