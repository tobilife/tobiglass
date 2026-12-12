import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { Switch as Root } from './sdk/switch-field'

// 시험을 먼저 쓰기 위한 자리: 내보내는 이름과 타입만 맞고, 그리는 것은 틀리다

export type SwitchFieldProps = Omit<ComponentProps<typeof Root>, 'children'> & {
  label: ReactNode
  description?: ReactNode
  glass?: Partial<GlassOptions> | false
  motion?: boolean
}

export function SwitchField(props: SwitchFieldProps): ReactElement {
  return <div>{props.label}</div>
}
