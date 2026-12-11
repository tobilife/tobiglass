import type { ComponentProps, ReactElement } from 'react'

type Size = number | string
export type SkeletonProps = ComponentProps<'span'> & { width?: Size; height?: Size; radius?: Size; circle?: boolean }

// 시험 먼저: 아직 구현 전
export const Skeleton = (_: SkeletonProps): ReactElement => <span />
export const SkeletonText = (_: ComponentProps<'span'> & { lines?: number }): ReactElement => <span />
export const SkeletonGroup = ({ children }: ComponentProps<'div'> & { label?: string }): ReactElement => <div>{children}</div>
