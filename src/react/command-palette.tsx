// 시험을 먼저 쓰기 위한 자리표시: 내보내는 이름과 타입은 진짜와 같고, 마크업은 일부러 틀렸다
import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { PressOptions } from '../dom/press'
import type { CommandGroup, CommandItem, CommandProps, CommandSeparator, DialogContent as Content, DialogProps, DialogTrigger as Trigger } from './sdk/command-palette'

type Kids = { children?: unknown }
const box = ({ children }: Kids): ReactElement => <div>{children as ReactNode}</div>

export type CommandPaletteTriggerProps = ComponentProps<typeof Trigger> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
  /** 젤 같은 누름. 기본 켜짐, `false`면 끈다. */
  press?: boolean | Partial<PressOptions>
}

export type CommandPaletteContentProps = Omit<ComponentProps<typeof Content>, 'children'> &
  Pick<CommandProps, 'onAction' | 'filter' | 'query' | 'defaultQuery' | 'onQueryChange' | 'value' | 'defaultValue' | 'onValueChange' | 'loop'> & {
    /** 팔레트의 이름. 화면에는 안 보이고 다이얼로그를 이름 짓는다. */
    label: string
    /** 검색칸의 이름. 기본 `"Search commands"`. */
    searchLabel?: string
    /** 검색칸의 자리 글. */
    placeholder?: string
    /** 맞는 명령이 없을 때의 글. */
    empty?: ReactNode
    /** 패널 유리 옵션. */
    glass?: Partial<GlassOptions>
    /** 명령들. */
    children?: ReactNode
  }

export type CommandPaletteGroupProps = ComponentProps<typeof CommandGroup> & {
  /** 묶음의 이름. */
  heading: string
}

export const CommandPalette = (props: DialogProps): ReactElement => box(props)
export const CommandPaletteTrigger = (props: CommandPaletteTriggerProps): ReactElement => box(props)
export const CommandPaletteContent = (_: CommandPaletteContentProps): ReactElement => <div />
export const CommandPaletteGroup = (props: CommandPaletteGroupProps): ReactElement => box(props)
export const CommandPaletteItem = (props: ComponentProps<typeof CommandItem>): ReactElement => box(props)
export const CommandPaletteSeparator = (_: ComponentProps<typeof CommandSeparator>): ReactElement => <div />
