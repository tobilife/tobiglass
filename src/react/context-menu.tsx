import type { ComponentProps, KeyboardEvent, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { CHECK, POPUP_AWAY, POPUP_BOX, popupItems } from '../dom/skins/popup'
import { useGlass } from './use-glass'
import { Style, useMergedRef, withParts } from './parts'
import {
  Menu as ContextMenu,
  MenuCheckboxItem as CheckboxItem,
  MenuContent as Content,
  MenuContextTrigger as Trigger,
  MenuGroup as ContextMenuGroup,
  MenuGroupLabel as ContextMenuGroupLabel,
  MenuItem as ContextMenuItem,
  MenuItemIndicator,
  MenuRadioGroup as ContextMenuRadioGroup,
  MenuRadioItem as RadioItem,
  MenuSeparator as ContextMenuSeparator,
  MenuShortcut as ContextMenuShortcut,
  MenuSub as ContextMenuSub,
  MenuSubTrigger as ContextMenuSubTrigger,
} from './sdk/context-menu'
import { Tokens } from './tokens'

const A = '[data-tobi=context-menu-trigger]'
const C = '[data-tobi=context-menu]'
const ITEMS = ['menu-item', 'menu-checkbox-item', 'menu-radio-item', 'menu-trigger'].map((slot) => `${C} [data-slot=${slot}]`).join()
// 메뉴와 같은 유리판(템플릿 146)을 누른 자리에 띄운다. 길게 눌러 손가락으로도 여니 줄은 44pt
// 길게 누를 때 iOS 말풍선은 UI SDK가 영역에 직접 끈다(-webkit-touch-callout)
// 하위 메뉴 표시 ›는 유니코드 거울 글자라 RTL에서 스스로 ‹가 된다
const CSS = `${A}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px}[data-slot=menu-content]${C}{${POPUP_BOX};min-width:220px}[data-slot=menu-content]${C}:is([data-starting-style],[data-ending-style]){${POPUP_AWAY}}${popupItems(ITEMS)}:is(${ITEMS}){min-height:44px}${C} [data-destructive]{color:var(--tobi-danger)}${C} [data-slot=menu-trigger]::after{content:"›";margin-inline-start:auto;color:var(--tobi-soft);font-size:18px}${C} [data-slot=menu-shortcut]{margin-inline-start:auto;font:500 12px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--tobi-soft)}${C} [data-slot=menu-separator]{height:1px;margin:6px 8px;background:color-mix(in srgb,var(--tobi-ink) 14%,transparent)}${C} [data-slot=menu-group-label]{padding:8px 12px 4px;font-size:13px;font-weight:600;color:var(--tobi-soft)}${C} [data-slot=menu-item-indicator]{display:grid;place-items:center;width:16px;height:16px;flex:none;color:var(--tobi-accent)}${C} [data-slot=menu-item-indicator][data-unchecked]{visibility:hidden}${C} [data-slot=menu-item-indicator] svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}@media (prefers-reduced-motion:reduce){[data-slot=menu-content]${C}{transition:opacity .15s}[data-slot=menu-content]${C}:is([data-starting-style],[data-ending-style]){scale:1}:is(${ITEMS}){transition:none}}@media (prefers-reduced-transparency:reduce){[data-slot=menu-content]${C}{background:Canvas}}@media (forced-colors:active){[data-slot=menu-content]${C}{border:1px solid CanvasText}${C} [data-slot=menu-separator]{background:CanvasText}${A}:focus-visible{outline-color:Highlight}}`

export type ContextMenuTriggerProps = ComponentProps<typeof Trigger>

/**
 * 메뉴를 여는 영역. 오른쪽 클릭과 길게 누르기는 누른 자리에, Shift+F10과 메뉴 키는 초점 받은 요소 옆에 연다.
 * 브라우저 대부분이 Shift+F10을 `contextmenu`로 바꿔 주지만 macOS와 일부 엔진은 그러지 않는다: 그때도 열리게 키를 직접 받는다.
 */
export function ContextMenuTrigger({ onKeyDown, disabled, ...props }: ContextMenuTriggerProps): ReactElement {
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (disabled || event.defaultPrevented || event.key !== 'F10' || !event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return
    // 기본 동작을 막아 브라우저가 따로 메뉴를 띄우지 않게 하고, 버튼 없는 contextmenu(키보드에서 온 것)를 초점 받은 요소에서 보낸다
    event.preventDefault()
    event.target.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, composed: true }))
  }
  return (
    <>
      <Tokens />
      <Style name="context-menu" css={CSS} />
      <Trigger {...props} disabled={disabled} onKeyDown={keys} data-tobi="context-menu-trigger" />
    </>
  )
}

export type ContextMenuContentProps = ComponentProps<typeof Content> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
}

/**
 * 누른 자리에 뜨는 메뉴 유리판. 동작(화살표, 첫 글자로 찾기, Enter, Esc, 하위 메뉴, 체크·라디오 항목, 초점 돌려주기)은 UI SDK의 Menu.
 */
export function ContextMenuContent({ glass, ref, ...props }: ContextMenuContentProps): ReactElement {
  const local = useGlass<HTMLDivElement>(glass)
  const merged = useMergedRef(ref, local)
  return (
    <>
      <Tokens />
      <Style name="context-menu" css={CSS} />
      <Content {...props} data-tobi="context-menu" ref={merged} />
    </>
  )
}

const TICK = (
  <MenuItemIndicator keepMounted>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={CHECK} />
    </svg>
  </MenuItemIndicator>
)

/** 켜고 끄는 항목. 앞에 체크 표시가 붙는다. */
export const ContextMenuCheckboxItem = ({ children, ...props }: ComponentProps<typeof CheckboxItem>): ReactElement => (
  <CheckboxItem {...props}>{withParts(TICK, children)}</CheckboxItem>
)

/** `ContextMenuRadioGroup` 안에서 하나만 고르는 항목. 앞에 체크 표시가 붙는다. */
export const ContextMenuRadioItem = ({ children, ...props }: ComponentProps<typeof RadioItem>): ReactElement => (
  <RadioItem {...props}>{withParts(TICK, children)}</RadioItem>
)

// UI SDK에서 하위 메뉴 판은 메뉴 판과 같은 부품이다
export { ContextMenu, ContextMenuContent as ContextMenuSubContent, ContextMenuGroup, ContextMenuGroupLabel, ContextMenuItem, ContextMenuRadioGroup, ContextMenuSeparator, ContextMenuShortcut, ContextMenuSub, ContextMenuSubTrigger }
