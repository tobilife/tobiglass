// 시험을 먼저 쓰기 위한 자리표시: 내보내는 이름과 타입은 진짜와 같고, 마크업은 일부러 틀렸다
import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { DrawerClose as Close, DrawerContent as Content, DrawerDescription as Description, DrawerProps, DrawerTitle as Title, DrawerTrigger as Trigger } from './sdk/sheet'

type Kids = { children?: unknown }
const box = ({ children }: Kids): ReactElement => <div>{typeof children === 'function' ? null : (children as ReactNode)}</div>

export type SheetProps = Omit<DrawerProps, 'side' | 'snapPoints' | 'snapPoint' | 'defaultSnapPoint' | 'onSnapPointChange' | 'modalAbove'> & {
  /** 들어오는 변. */
  side?: 'start' | 'end'
}

export type SheetContentProps = ComponentProps<typeof Content> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
  /** 닫기 단추 이름. */
  closeLabel?: string | false
}

export const Sheet = (props: SheetProps): ReactElement => box(props)
export const SheetTrigger = (props: ComponentProps<typeof Trigger>): ReactElement => box(props)
export const SheetContent = (props: SheetContentProps): ReactElement => box(props)
export const SheetTitle = (props: ComponentProps<typeof Title>): ReactElement => box(props)
export const SheetDescription = (props: ComponentProps<typeof Description>): ReactElement => box(props)
export const SheetFooter = (props: ComponentProps<'div'>): ReactElement => box(props)
export const SheetClose = (props: ComponentProps<typeof Close>): ReactElement => box(props)
