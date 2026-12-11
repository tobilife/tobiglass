// 시험을 먼저 쓰기 위한 자리표시: 내보내는 이름과 타입은 진짜와 같고, 마크업은 일부러 틀렸다
import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { HoverCard as Root, HoverCardContent as Content, HoverCardTrigger as Trigger } from './sdk/hover-card'

type Kids = { children?: unknown }
const box = ({ children }: Kids): ReactElement => <div>{children as ReactNode}</div>

export type HoverCardContentProps = ComponentProps<typeof Content> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
}

export const HoverCard = (props: ComponentProps<typeof Root>): ReactElement => box(props)
export const HoverCardTrigger = (props: ComponentProps<typeof Trigger>): ReactElement => box(props)
export const HoverCardContent = (_: HoverCardContentProps): ReactElement => <div />
