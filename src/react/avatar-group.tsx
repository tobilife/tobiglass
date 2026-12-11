import type { ComponentProps, ReactElement } from 'react'

export type AvatarGroupProps = ComponentProps<'div'> & { label: string; max?: number; total?: number; moreLabel?: (count: number) => string }

// 시험 먼저: 아직 구현 전
export const AvatarGroup = ({ children }: AvatarGroupProps): ReactElement => <div>{children}</div>
