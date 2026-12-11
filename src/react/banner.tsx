import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { Tone } from './alert'

export type BannerProps = ComponentProps<'section'> & { label?: string; tone?: Tone; icon?: ReactNode | false; onDismiss?: () => void; dismissLabel?: string; sticky?: boolean; glass?: boolean | Partial<GlassOptions> }

// 시험 먼저: 아직 구현 전
export const Banner = ({ children }: BannerProps): ReactElement => <div>{children}</div>
