// 시험을 먼저 쓰기 위한 자리표시: 내보내는 이름과 타입은 진짜와 같고, 마크업은 일부러 틀렸다
import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { DrawerClose as Close, DrawerContent as Content, DrawerDescription as Description, DrawerProps, DrawerTitle as Title, DrawerTrigger as Trigger, SnapPoint } from './sdk/bottom-sheet'

type Kids = { children?: unknown }
const box = ({ children }: Kids): ReactElement => <div>{typeof children === 'function' ? null : (children as ReactNode)}</div>

/** 멈춤 지점. */
export type Detent = 'medium' | 'large' | SnapPoint

type Details = Parameters<NonNullable<DrawerProps['onSnapPointChange']>>[1]

export type BottomSheetProps = Omit<DrawerProps, 'side' | 'snapPoints' | 'snapPoint' | 'defaultSnapPoint' | 'onSnapPointChange' | 'modalAbove'> & {
  /** 설 수 있는 지점. */
  detents?: Detent[]
  /** 지금 선 지점. */
  detent?: Detent | null
  /** 열릴 때 설 지점. */
  defaultDetent?: Detent
  /** 옮겨 섰을 때. */
  onDetentChange?: (detent: Detent, details: Details) => void
  /** 이 지점까지는 뒤 페이지를 쓸 수 있다. */
  undimmedUntil?: Detent
}

export type BottomSheetContentProps = ComponentProps<typeof Content> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
  /** 손잡이 이름. */
  handle?: boolean | string
  /** 닫기 단추 이름. */
  closeLabel?: string | false
}

export const BottomSheet = (props: BottomSheetProps): ReactElement => box(props)
export const BottomSheetTrigger = (props: ComponentProps<typeof Trigger>): ReactElement => box(props)
export const BottomSheetContent = (props: BottomSheetContentProps): ReactElement => box(props)
export const BottomSheetTitle = (props: ComponentProps<typeof Title>): ReactElement => box(props)
export const BottomSheetDescription = (props: ComponentProps<typeof Description>): ReactElement => box(props)
export const BottomSheetClose = (props: ComponentProps<typeof Close>): ReactElement => box(props)
