import type { ComponentProps, ReactElement } from 'react'

import { Separator as Root } from './sdk/separator'

export type SeparatorProps = ComponentProps<typeof Root>

// 시험 먼저: 아직 구현 전
export const Separator = (_: SeparatorProps): ReactElement => <hr />
