// 시험을 먼저 쓰기 위한 자리표시: 내보내는 이름과 타입은 진짜와 같고, 마크업은 일부러 틀렸다
import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type {
  Menu,
  MenuCheckboxItem as CheckboxItem,
  MenuContent as Content,
  MenuContextTrigger as Trigger,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem as RadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubTrigger,
} from './sdk/context-menu'

type Kids = { children?: unknown }
const box = ({ children }: Kids): ReactElement => <div>{children as ReactNode}</div>

export type ContextMenuTriggerProps = ComponentProps<typeof Trigger>

export type ContextMenuContentProps = ComponentProps<typeof Content> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
}

export const ContextMenu = (props: ComponentProps<typeof Menu>): ReactElement => box(props)
export const ContextMenuTrigger = (props: ContextMenuTriggerProps): ReactElement => box(props)
export const ContextMenuContent = (_: ContextMenuContentProps): ReactElement => <div />
export const ContextMenuSubContent = (_: ContextMenuContentProps): ReactElement => <div />
export const ContextMenuItem = (props: ComponentProps<typeof MenuItem>): ReactElement => box(props)
export const ContextMenuCheckboxItem = (props: ComponentProps<typeof CheckboxItem>): ReactElement => box(props)
export const ContextMenuRadioGroup = (props: ComponentProps<typeof MenuRadioGroup>): ReactElement => box(props)
export const ContextMenuRadioItem = (props: ComponentProps<typeof RadioItem>): ReactElement => box(props)
export const ContextMenuGroup = (props: ComponentProps<typeof MenuGroup>): ReactElement => box(props)
export const ContextMenuGroupLabel = (props: ComponentProps<typeof MenuGroupLabel>): ReactElement => box(props)
export const ContextMenuSeparator = (_: ComponentProps<typeof MenuSeparator>): ReactElement => <div />
export const ContextMenuShortcut = (props: ComponentProps<typeof MenuShortcut>): ReactElement => box(props)
export const ContextMenuSub = (props: ComponentProps<typeof MenuSub>): ReactElement => box(props)
export const ContextMenuSubTrigger = (props: ComponentProps<typeof MenuSubTrigger>): ReactElement => box(props)
