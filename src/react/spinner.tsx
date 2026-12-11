import type { ComponentProps, ReactElement } from 'react'

export type SpinnerProps = Omit<ComponentProps<'span'>, 'children'> & { label?: string | false; size?: number }

// 시험 먼저: 아직 구현 전
export const Spinner = (_: SpinnerProps): ReactElement => <span />
