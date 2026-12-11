import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'

export type EmptyStateProps = ComponentProps<'div'> & { glass?: boolean | Partial<GlassOptions> }

// 시험 먼저: 아직 구현 전
export const EmptyState = ({ children }: EmptyStateProps): ReactElement => <div>{children}</div>
export const EmptyStateIcon = ({ children }: ComponentProps<'div'>): ReactElement => <div>{children}</div>
export const EmptyStateTitle = ({ children }: ComponentProps<'h3'> & { level?: 1 | 2 | 3 | 4 | 5 | 6 }): ReactElement => <div>{children}</div>
export const EmptyStateDescription = ({ children }: ComponentProps<'p'>): ReactElement => <div>{children}</div>
export const EmptyStateActions = ({ children }: ComponentProps<'div'>): ReactElement => <div>{children}</div>
