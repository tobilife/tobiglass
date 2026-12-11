import type { ComponentProps, ReactElement } from 'react'

export type StatDeltaProps = ComponentProps<'dd'> & { trend: 'up' | 'down' | 'flat'; intent?: 'positive' | 'negative' | 'neutral'; trendLabel?: string }

// 시험 먼저: 아직 구현 전
export const Stat = ({ children }: ComponentProps<'dl'>): ReactElement => <div>{children}</div>
export const StatLabel = ({ children }: ComponentProps<'dt'>): ReactElement => <div>{children}</div>
export const StatValue = ({ children }: ComponentProps<'dd'>): ReactElement => <div>{children}</div>
export const StatDelta = ({ children }: StatDeltaProps): ReactElement => <div>{children}</div>
export const StatHelp = ({ children }: ComponentProps<'dd'>): ReactElement => <div>{children}</div>
