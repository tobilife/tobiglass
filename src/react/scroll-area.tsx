import type { ComponentProps, ReactElement, ReactNode } from 'react'

import { ScrollArea as Root } from './sdk/scroll-area'

// 자리 표시: 시험을 먼저 쓴다. 진짜 구현이 이 파일을 바꾼다
type RootProps = ComponentProps<typeof Root>

export type ScrollAreaProps = Omit<RootProps, 'children'> & {
  label: string
  orientation?: 'vertical' | 'horizontal' | 'both'
  children?: ReactNode
}

export function ScrollArea({ label, orientation, children, ...props }: ScrollAreaProps): ReactElement {
  void [label, orientation, props]
  return <div>{children}</div>
}
