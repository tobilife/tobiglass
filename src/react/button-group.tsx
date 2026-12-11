import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'

export type ButtonGroupProps = ComponentProps<'div'> & { label: string; orientation?: 'horizontal' | 'vertical'; glass?: boolean | Partial<GlassOptions> }

// 시험 먼저: 아직 구현 전
export const ButtonGroup = ({ children }: ButtonGroupProps): ReactElement => <div>{children}</div>
