import type { ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { PressOptions } from '../dom/press'
import { Button as Root, type ButtonProps as RootProps } from './sdk/icon-button'

export type IconButtonProps = Omit<RootProps, 'children' | 'aria-label'> & { label: string; children?: ReactNode; size?: 'sm' | 'md' | 'lg'; glass?: Partial<GlassOptions>; press?: boolean | Partial<PressOptions> }

// 시험 먼저: 아직 구현 전
export const IconButton = ({ label: _l, size: _s, glass: _g, press: _p, ...props }: IconButtonProps): ReactElement => <Root {...props} />
