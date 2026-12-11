import type { ComponentProps, ReactElement } from 'react'

import { Resizable as Root, ResizableHandle, ResizablePanel } from './sdk/split-view'

// 자리 표시: 시험을 먼저 쓴다. 진짜 구현이 이 파일을 바꾼다
export type SplitViewProps = ComponentProps<typeof Root>

export function SplitView({ children }: SplitViewProps): ReactElement {
  return <div>{typeof children === 'function' ? null : children}</div>
}

export type SplitViewPanelProps = ComponentProps<typeof ResizablePanel>

export const SplitViewPanel = ({ children }: SplitViewPanelProps): ReactElement => <div>{typeof children === 'function' ? null : children}</div>

export type SplitViewHandleProps = Omit<ComponentProps<typeof ResizableHandle>, 'children'> & {
  label?: string
}

export function SplitViewHandle({ label }: SplitViewHandleProps): ReactElement {
  void label
  return <div />
}
