import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { TreeGroup as Group, TreeItem as Item, TreeItemData, TreeItemLabel as Label, TreeMode, TreeProps as RootProps } from './sdk/tree'

// 자리표시: 시험이 먼저 들어간다. 진짜 구현이 이 파일을 바꾼다 (모양도 동작도 아직 없다)

export type { TreeItemData, TreeMode }

type NoChecks = { checkable?: never; checked?: never; defaultChecked?: never; onCheckedChange?: never; checkStrategy?: never }

export type TreeProps<Mode extends TreeMode = 'single'> = RootProps<Mode> & NoChecks

const plain = (children: unknown): ReactNode => (typeof children === 'function' ? null : (children as ReactNode))

export function Tree<Mode extends TreeMode = 'single'>(props: TreeProps<Mode>): ReactElement {
  return <div>{plain(props.children)}</div>
}

export function TreeItemLabel({ children }: ComponentProps<typeof Label>): ReactElement {
  return <span>{plain(children)}</span>
}

export function TreeItem({ children }: ComponentProps<typeof Item>): ReactElement {
  return <div>{plain(children)}</div>
}

export function TreeGroup({ children }: ComponentProps<typeof Group>): ReactElement {
  return <div>{plain(children)}</div>
}
