// 시험을 먼저 쓰기 위한 자리표시: 내보내는 이름과 타입은 진짜와 같고, 마크업은 일부러 틀렸다
import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { Dialog as Root, DialogClose as Close, DialogContent as Content, DialogDescription as Description, DialogTitle as Title, DialogTrigger as Trigger } from './sdk/action-sheet'

type Kids = { children?: unknown }
const box = ({ children }: Kids): ReactElement => <div>{typeof children === 'function' ? null : (children as ReactNode)}</div>

export type ActionSheetContentProps = ComponentProps<typeof Content> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
}

export type ActionSheetActionProps = ComponentProps<typeof Close> & {
  /** 빨간 글자. */
  destructive?: boolean
}

export const ActionSheet = (props: ComponentProps<typeof Root>): ReactElement => box(props)
export const ActionSheetTrigger = (props: ComponentProps<typeof Trigger>): ReactElement => box(props)
export const ActionSheetContent = (props: ActionSheetContentProps): ReactElement => box(props)
export const ActionSheetTitle = (props: ComponentProps<typeof Title>): ReactElement => box(props)
export const ActionSheetDescription = (props: ComponentProps<typeof Description>): ReactElement => box(props)
export const ActionSheetAction = (props: ActionSheetActionProps): ReactElement => box(props)
export const ActionSheetCancel = (props: ComponentProps<typeof Close>): ReactElement => box(props)
export type { DialogProps as ActionSheetProps } from './sdk/action-sheet'
