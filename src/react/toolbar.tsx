// 시험을 먼저 쓰기 위한 자리표시: 내보내는 이름과 타입은 진짜와 같고, 마크업은 일부러 틀렸다
import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { Toggle, Toolbar as Root, ToolbarButton as Button, ToolbarGroup as Group, ToolbarInput as Input, ToolbarLink as Link, ToolbarSeparator as Separator } from './sdk/toolbar'

export type ToolbarProps = Omit<ComponentProps<typeof Root>, 'aria-label'> & {
  /** 막대가 무엇을 하는가. */
  label: string
  /** 캡슐 유리. */
  glass?: boolean | Partial<GlassOptions>
}

export function Toolbar({ children }: ToolbarProps): ReactElement {
  return <div>{children as ReactNode}</div>
}

export const ToolbarButton = ({ children }: ComponentProps<typeof Button>): ReactElement => <span>{children as ReactNode}</span>
export const ToolbarToggle = ({ children }: ComponentProps<typeof Toggle>): ReactElement => <span>{children as ReactNode}</span>
export const ToolbarLink = ({ children }: ComponentProps<typeof Link>): ReactElement => <span>{children as ReactNode}</span>
export const ToolbarInput = (_: ComponentProps<typeof Input>): ReactElement => <span />
export const ToolbarGroup = ({ children }: ComponentProps<typeof Group>): ReactElement => <div>{children as ReactNode}</div>
export const ToolbarSeparator = (_: ComponentProps<typeof Separator>): ReactElement => <span />
