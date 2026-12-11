import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { Avatar as Root, AvatarFallback, AvatarImage } from './sdk/avatar'

export type AvatarProps = ComponentProps<typeof Root> & { size?: 'sm' | 'md' | 'lg' | 'xl' | number; shape?: 'circle' | 'square'; glass?: boolean | Partial<GlassOptions> }

// 시험 먼저: 아직 구현 전
export const Avatar = ({ size: _s, shape: _h, glass: _g, ...props }: AvatarProps): ReactElement => <Root {...props} />
export { AvatarFallback, AvatarImage }
