// 시험을 먼저 쓰기 위한 자리표시: 내보내는 이름과 타입은 진짜와 같고, 마크업은 일부러 틀렸다
import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type {
  NavigationMenuContent as Content,
  NavigationMenuItem as Item,
  NavigationMenuLink as Link,
  NavigationMenuList as List,
  NavigationMenuProps as RootProps,
  NavigationMenuTrigger as Trigger,
} from './sdk/navigation-menu'

export type NavigationMenuProps = RootProps & {
  /** 탐색 영역의 이름. */
  label?: string
}

export type NavigationMenuListProps = ComponentProps<typeof List> & {
  /** 캡슐 유리. */
  glass?: boolean | Partial<GlassOptions>
}

export type NavigationMenuContentProps = ComponentProps<typeof Content> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
}

export const NavigationMenu = ({ children }: NavigationMenuProps): ReactElement => <div>{children as ReactNode}</div>
export const NavigationMenuList = ({ children }: NavigationMenuListProps): ReactElement => <div>{children as ReactNode}</div>
export const NavigationMenuItem = ({ children }: ComponentProps<typeof Item>): ReactElement => <div>{children as ReactNode}</div>
export const NavigationMenuTrigger = ({ children }: ComponentProps<typeof Trigger>): ReactElement => <span>{children as ReactNode}</span>
export const NavigationMenuContent = (_: NavigationMenuContentProps): ReactElement => <div />
export const NavigationMenuLink = ({ children }: ComponentProps<typeof Link>): ReactElement => <span>{children as ReactNode}</span>
