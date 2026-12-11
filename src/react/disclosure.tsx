import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { Collapsible as Root, CollapsiblePanel as Panel, CollapsibleTrigger as Trigger } from './sdk/disclosure'

// 자리표시: 시험이 먼저 들어간다. 진짜 구현이 이 파일을 바꾼다 (모양도 동작도 아직 없다)

export type DisclosureProps = ComponentProps<typeof Root>
export type DisclosureTriggerProps = ComponentProps<typeof Trigger>
export type DisclosurePanelProps = ComponentProps<typeof Panel>

const plain = (children: unknown): ReactNode => (typeof children === 'function' ? null : (children as ReactNode))

export function Disclosure({ children }: DisclosureProps): ReactElement {
  return <div>{plain(children)}</div>
}

export function DisclosureTrigger({ children }: DisclosureTriggerProps): ReactElement {
  return <div>{plain(children)}</div>
}

export function DisclosurePanel({ children }: DisclosurePanelProps): ReactElement {
  return <div>{plain(children)}</div>
}
