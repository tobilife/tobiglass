import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { TimelineDescription as Description, TimelineItem as Item, Timeline as Root, TimelineTime as Time, TimelineTitle as Title } from './sdk/timeline'

// 자리표시: 시험이 먼저 들어간다. 진짜 구현이 이 파일을 바꾼다 (모양도 동작도 아직 없다)

export type TimelineProps = ComponentProps<typeof Root>

export type TimelineItemProps = ComponentProps<typeof Item> & {
  /** 점 안에 그릴 것(아이콘). */
  marker?: ReactNode
}

const plain = (children: unknown): ReactNode => (typeof children === 'function' ? null : (children as ReactNode))

export function Timeline({ children }: TimelineProps): ReactElement {
  return <div>{plain(children)}</div>
}

export function TimelineItem({ children }: TimelineItemProps): ReactElement {
  return <div>{plain(children)}</div>
}

export function TimelineTime({ children }: ComponentProps<typeof Time>): ReactElement {
  return <span>{plain(children)}</span>
}

export function TimelineTitle({ children }: ComponentProps<typeof Title>): ReactElement {
  return <span>{plain(children)}</span>
}

export function TimelineDescription({ children }: ComponentProps<typeof Description>): ReactElement {
  return <span>{plain(children)}</span>
}
