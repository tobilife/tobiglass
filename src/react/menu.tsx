import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { CHECK, POPUP_AWAY, POPUP_BOX, popupItems } from '../dom/skins/popup'
import { useGlass } from './use-glass'
import { Style, useMergedRef, withParts } from './parts'
import {
  Menu,
  MenuCheckboxItem as CheckboxItem,
  MenuContent as Content,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem as RadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent as SubContent,
  MenuSubTrigger,
  MenuTrigger,
} from './sdk/menu'
import { Tokens } from './tokens'

const M = '[data-tobi=menu]'
const ITEMS = [`${M} [data-slot=menu-item]`, `${M} [data-slot=menu-checkbox-item]`, `${M} [data-slot=menu-radio-item]`, `${M} [data-slot=menu-trigger]`].join()
// 템플릿 146의 컨텍스트 메뉴: 유리판 안에 둥근 줄, 끝에 단축키, 사이에 가는 선
const CSS = `[data-slot=menu-content]${M}{${POPUP_BOX};min-width:max(var(--anchor-width,0px),220px)}[data-slot=menu-content]${M}:is([data-starting-style],[data-ending-style]){${POPUP_AWAY}}${popupItems(ITEMS)}${M} [data-destructive]{color:var(--tobi-danger)}${M} [data-slot=menu-trigger]::after{content:"›";content:"›"/"";margin-inline-start:auto;color:var(--tobi-soft);font-size:18px}${M} [data-slot=menu-shortcut]{margin-inline-start:auto;font:500 12px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--tobi-soft)}${M} [data-slot=menu-separator]{height:1px;margin:6px 8px;background:color-mix(in srgb,var(--tobi-ink) 14%,transparent)}${M} [data-slot=menu-group-label]{padding:8px 12px 4px;font-size:13px;font-weight:600;color:var(--tobi-soft)}${M} [data-slot=menu-item-indicator]{display:grid;place-items:center;width:16px;height:16px;flex:none;color:var(--tobi-accent)}${M} [data-slot=menu-item-indicator][data-unchecked]{visibility:hidden}${M} [data-slot=menu-item-indicator] svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}@media (prefers-reduced-motion:reduce){[data-slot=menu-content]${M}{transition:opacity .15s}[data-slot=menu-content]${M}:is([data-starting-style],[data-ending-style]){scale:1}}@media (forced-colors:active){[data-slot=menu-content]${M}{border:1px solid CanvasText}${M} [data-slot=menu-separator]{background:CanvasText}}`

export type MenuContentProps = ComponentProps<typeof Content> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
}

/**
 * 명령 목록이 담긴 유리판. 동작(화살표, 첫 글자로 찾기, Enter, Esc, 하위 메뉴, 체크·라디오 항목)은 UI SDK의 Menu.
 * 하위 메뉴(`MenuSubContent`)도 같은 판이다.
 */
export function MenuContent({ glass, ref, sideOffset = 8, ...props }: MenuContentProps): ReactElement {
  const local = useGlass<HTMLDivElement>(glass)
  const merged = useMergedRef(ref, local)
  return (
    <>
      <Tokens />
      <Style name="menu" css={CSS} />
      <Content sideOffset={sideOffset} {...props} data-tobi="menu" ref={merged} />
    </>
  )
}

/** 하위 메뉴의 유리판. */
export function MenuSubContent({ glass, ref, ...props }: MenuContentProps): ReactElement {
  const local = useGlass<HTMLDivElement>(glass)
  const merged = useMergedRef(ref, local)
  return <SubContent {...props} data-tobi="menu" ref={merged} />
}

const TICK = (
  <MenuItemIndicator keepMounted>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={CHECK} />
    </svg>
  </MenuItemIndicator>
)

/** 켜고 끄는 항목. 앞에 체크 표시가 붙는다. */
export const MenuCheckboxItem = ({ children, ...props }: ComponentProps<typeof CheckboxItem>): ReactElement => (
  <CheckboxItem {...props}>{withParts(TICK, children)}</CheckboxItem>
)

/** `MenuRadioGroup` 안에서 하나만 고르는 항목. 앞에 체크 표시가 붙는다. */
export const MenuRadioItem = ({ children, ...props }: ComponentProps<typeof RadioItem>): ReactElement => (
  <RadioItem {...props}>{withParts(TICK, children)}</RadioItem>
)

export { Menu, MenuGroup, MenuGroupLabel, MenuItem, MenuRadioGroup, MenuSeparator, MenuShortcut, MenuSub, MenuSubTrigger, MenuTrigger }
