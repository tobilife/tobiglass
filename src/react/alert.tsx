import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'

export type Tone = 'info' | 'success' | 'warning' | 'danger'
export type AlertProps = ComponentProps<'div'> & { tone?: Tone; live?: boolean; icon?: ReactNode | false; onDismiss?: () => void; dismissLabel?: string; glass?: boolean | Partial<GlassOptions> }

// 시험 먼저: 아직 구현 전
export const Alert = ({ children }: AlertProps): ReactElement => <div>{children}</div>
export const AlertTitle = (props: ComponentProps<'div'>): ReactElement => <div {...props} />
export const AlertDescription = (props: ComponentProps<'div'>): ReactElement => <div {...props} />
export const AlertActions = (props: ComponentProps<'div'>): ReactElement => <div {...props} />
