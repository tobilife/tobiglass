import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { PopoverContent, PopoverProps } from './sdk/coach-mark'

// 자리표시: 시험이 먼저 실패하도록 타입만 맞춘다. 실제 구현이 이 파일을 바꾼다

export interface CoachMarkStep {
  anchor: HTMLElement | string | null
  title: ReactNode
  text?: ReactNode
}

type Placement = Pick<ComponentProps<typeof PopoverContent>, 'side' | 'align' | 'sideOffset'>

export type CoachMarkProps = Omit<PopoverProps, 'children'> &
  Placement & {
    steps: readonly CoachMarkStep[]
    step?: number
    defaultStep?: number
    onStepChange?: (step: number) => void
    onDone?: () => void
    nextLabel?: string
    doneLabel?: string
    closeLabel?: string
    formatCount?: (step: number, total: number) => string
    glass?: Partial<GlassOptions>
  }

export function CoachMark(_props: CoachMarkProps): ReactElement {
  return <div />
}
