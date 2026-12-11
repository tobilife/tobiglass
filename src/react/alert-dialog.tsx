// 시험을 먼저 쓰기 위한 자리표시: 내보내는 이름과 타입은 진짜와 같고, 마크업은 일부러 틀렸다
import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { AlertDialog as Root, AlertDialogClose as Close, AlertDialogContent as Content, AlertDialogDescription as Description, AlertDialogTitle as Title, AlertDialogTrigger as Trigger } from './sdk/alert-dialog'

type Kids = { children?: unknown }
const box = ({ children }: Kids): ReactElement => <div>{typeof children === 'function' ? null : (children as ReactNode)}</div>

export type AlertDialogContentProps = ComponentProps<typeof Content> & {
  /** 판 유리 옵션. */
  glass?: Partial<GlassOptions>
}

export type AlertDialogActionsProps = ComponentProps<'div'> & {
  /** 단추를 세로로 쌓는다. */
  stacked?: boolean
}

export type AlertDialogActionProps = ComponentProps<typeof Close> & {
  /** 단추의 색조. */
  tone?: 'default' | 'cancel' | 'destructive'
}

export const AlertDialog = (props: ComponentProps<typeof Root>): ReactElement => box(props)
export const AlertDialogTrigger = (props: ComponentProps<typeof Trigger>): ReactElement => box(props)
export const AlertDialogContent = (props: AlertDialogContentProps): ReactElement => box(props)
export const AlertDialogTitle = (props: ComponentProps<typeof Title>): ReactElement => box(props)
export const AlertDialogDescription = (props: ComponentProps<typeof Description>): ReactElement => box(props)
export const AlertDialogActions = (props: AlertDialogActionsProps): ReactElement => box(props)
export const AlertDialogAction = (props: AlertDialogActionProps): ReactElement => box(props)
export type { AlertDialogProps } from './sdk/alert-dialog'
