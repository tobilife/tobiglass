// 시험을 먼저 쓰기 위한 자리표시: 내보내는 이름과 타입은 진짜와 같고, 마크업은 일부러 틀렸다
import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type {
  Menu,
  Menubar as Root,
  MenuCheckboxItem as CheckboxItem,
  MenuContent as Content,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem as RadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubTrigger,
  MenuTrigger as Trigger,
} from './sdk/menubar'

type Kids = { children?: unknown }
const box = ({ children }: Kids): ReactElement => <div>{children as ReactNode}</div>

export type MenubarProps = Omit<ComponentProps<typeof Root>, 'aria-label'> & {
  /** 막대의 이름. */
  label: string
  /** 캡슐 유리. */
  glass?: boolean | Partial<GlassOptions>
}

export type MenubarContentProps = ComponentProps<typeof Content> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
}

export const Menubar = (props: MenubarProps): ReactElement => box(props)
export const MenubarMenu = (props: ComponentProps<typeof Menu>): ReactElement => box(props)
export const MenubarTrigger = (props: ComponentProps<typeof Trigger>): ReactElement => box(props)
export const MenubarContent = (_: MenubarContentProps): ReactElement => <div />
export const MenubarSubContent = (_: MenubarContentProps): ReactElement => <div />
export const MenubarItem = (props: ComponentProps<typeof MenuItem>): ReactElement => box(props)
export const MenubarCheckboxItem = (props: ComponentProps<typeof CheckboxItem>): ReactElement => box(props)
export const MenubarRadioGroup = (props: ComponentProps<typeof MenuRadioGroup>): ReactElement => box(props)
export const MenubarRadioItem = (props: ComponentProps<typeof RadioItem>): ReactElement => box(props)
export const MenubarGroup = (props: ComponentProps<typeof MenuGroup>): ReactElement => box(props)
export const MenubarGroupLabel = (props: ComponentProps<typeof MenuGroupLabel>): ReactElement => box(props)
export const MenubarSeparator = (_: ComponentProps<typeof MenuSeparator>): ReactElement => <div />
export const MenubarShortcut = (props: ComponentProps<typeof MenuShortcut>): ReactElement => box(props)
export const MenubarSub = (props: ComponentProps<typeof MenuSub>): ReactElement => box(props)
export const MenubarSubTrigger = (props: ComponentProps<typeof MenuSubTrigger>): ReactElement => box(props)
