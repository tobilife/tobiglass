import { useMemo, type ComponentProps, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { CHECK, POPUP_AWAY, POPUP_BOX, popupItems } from '../dom/skins/popup'
import { useGlass } from './use-glass'
import { Style, useMergedRef, withParts } from './parts'
import {
  Menu as MenubarMenu,
  Menubar as Root,
  MenuCheckboxItem as CheckboxItem,
  MenuContent as Content,
  MenuGroup as MenubarGroup,
  MenuGroupLabel as MenubarGroupLabel,
  MenuItem as MenubarItem,
  MenuItemIndicator,
  MenuRadioGroup as MenubarRadioGroup,
  MenuRadioItem as RadioItem,
  MenuSeparator as MenubarSeparator,
  MenuShortcut as MenubarShortcut,
  MenuSub as MenubarSub,
  MenuSubContent as SubContent,
  MenuSubTrigger as MenubarSubTrigger,
  MenuTrigger as Trigger,
} from './sdk/menubar'
import { Tokens } from './tokens'

const B = '[data-tobi=menubar]'
const T = '[data-tobi=menubar-trigger]'
const C = '[data-tobi=menubar-content]'
const ITEMS = ['menu-item', 'menu-checkbox-item', 'menu-radio-item', 'menu-trigger'].map((slot) => `${C} [data-slot=${slot}]`).join()
// 막대는 버튼 묶음과 같은 유리 캡슐, 메뉴는 메뉴·셀렉트와 같은 팝업 판(템플릿 146). 열린 메뉴의 단추는 옅게 칠해 둔다
// 항목은 집 모양(40px)보다 조금 높은 44pt: 손가락으로도 누른다. 하위 메뉴 표시 ›는 유니코드 거울 글자라 RTL에서 스스로 ‹가 된다
const CSS = `${B}{display:inline-flex;align-items:center;gap:2px;box-sizing:border-box;max-width:100%;padding:4px;border-radius:var(--menubar-radius,999px);color:var(--tobi-ink);--glass-tint:var(--tobi-tint);--glass-bevel:12;--glass-depth:20;--glass-blur:6;--glass-shadow:inset 0 0 0 1px var(--tobi-line),0 8px 22px -12px rgb(0 0 0/.4);background-color:var(--glass-tint);box-shadow:var(--glass-shadow)}${B}[data-orientation=vertical]{flex-direction:column;align-items:stretch;border-radius:var(--menubar-radius,24px)}${T}{appearance:none;box-sizing:border-box;display:inline-flex;align-items:center;gap:8px;min-height:44px;margin:0;padding:0 16px;border:0;border-radius:999px;background:none;font:inherit;font-size:14px;font-weight:600;line-height:1;color:inherit;cursor:default;user-select:none;-webkit-tap-highlight-color:transparent;transition:background-color var(--tobi-dur-1,.15s)}${T}:hover,${T}[data-open]{background:color-mix(in srgb,var(--tobi-ink) 10%,transparent)}${T}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:-2px}${T}[data-disabled]{opacity:.45}${C}{${POPUP_BOX};min-width:max(var(--anchor-width,0px),220px)}${C}:is([data-starting-style],[data-ending-style]){${POPUP_AWAY}}${popupItems(ITEMS)}:is(${ITEMS}){min-height:44px}${C} [data-destructive]{color:var(--tobi-danger)}${C} [data-slot=menu-trigger]::after{content:"›";content:"›"/"";margin-inline-start:auto;color:var(--tobi-soft);font-size:18px}${C} [data-slot=menu-shortcut]{margin-inline-start:auto;font:500 12px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--tobi-soft)}${C} [data-slot=menu-separator]{height:1px;margin:6px 8px;background:color-mix(in srgb,var(--tobi-ink) 14%,transparent)}${C} [data-slot=menu-group-label]{padding:8px 12px 4px;font-size:13px;font-weight:600;color:var(--tobi-soft)}${C} [data-slot=menu-item-indicator]{display:grid;place-items:center;width:16px;height:16px;flex:none;color:var(--tobi-accent)}${C} [data-slot=menu-item-indicator][data-unchecked]{visibility:hidden}${C} [data-slot=menu-item-indicator] svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}@media (prefers-reduced-motion:reduce){${T}{transition:none}${C}{transition:opacity .15s}${C}:is([data-starting-style],[data-ending-style]){scale:1}}@media (prefers-reduced-transparency:reduce){${B}{background-color:Canvas}}@media (forced-colors:active){${B},${C}{border:1px solid CanvasText}${T}[data-open]{background:Highlight;color:HighlightText}${C} [data-slot=menu-separator]{background:CanvasText}}`

export type MenubarProps = Omit<ComponentProps<typeof Root>, 'aria-label'> & {
  /** 막대의 이름 (예: "Application"). */
  label: string
  /** 캡슐 유리. 기본 켜짐. */
  glass?: boolean | Partial<GlassOptions>
}

/**
 * 데스크톱 앱처럼 메뉴 여러 개를 한 줄에 담은 유리 캡슐. 안에 `MenubarMenu`를 둔다.
 * 동작(탭 자리 하나, 막대와 열린 메뉴 사이의 화살표, 첫 글자로 찾기, Esc, 지나가며 바꿔 열기, RTL)은 UI SDK의 Menubar와 Menu.
 */
export function Menubar({ label, glass = true, ref, ...props }: MenubarProps): ReactElement {
  const options = useMemo(() => (typeof glass === 'object' ? glass : {}), [glass])
  const local = useGlass<HTMLDivElement>(options)
  const merged = useMergedRef(ref, local)
  return (
    <>
      <Tokens />
      <Style name="menubar" css={CSS} />
      <Root aria-label={label} {...props} data-tobi="menubar" ref={glass ? merged : ref} />
    </>
  )
}

/** 막대 위의 메뉴 이름 (`role="menuitem"`). 누르거나 아래 화살표로 메뉴를 연다. */
export const MenubarTrigger = (props: ComponentProps<typeof Trigger>): ReactElement => <Trigger {...props} data-tobi="menubar-trigger" />

export type MenubarContentProps = ComponentProps<typeof Content> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
}

/** 메뉴의 유리판. 메뉴·팝오버와 같은 팝업 모양이다. */
export function MenubarContent({ glass, ref, sideOffset = 6, ...props }: MenubarContentProps): ReactElement {
  const local = useGlass<HTMLDivElement>(glass)
  const merged = useMergedRef(ref, local)
  return <Content sideOffset={sideOffset} {...props} data-tobi="menubar-content" ref={merged} />
}

/** 하위 메뉴의 유리판. */
export function MenubarSubContent({ glass, ref, ...props }: MenubarContentProps): ReactElement {
  const local = useGlass<HTMLDivElement>(glass)
  const merged = useMergedRef(ref, local)
  return <SubContent {...props} data-tobi="menubar-content" ref={merged} />
}

const TICK = (
  <MenuItemIndicator keepMounted>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={CHECK} />
    </svg>
  </MenuItemIndicator>
)

/** 켜고 끄는 항목. 앞에 체크 표시가 붙는다. */
export const MenubarCheckboxItem = ({ children, ...props }: ComponentProps<typeof CheckboxItem>): ReactElement => (
  <CheckboxItem {...props}>{withParts(TICK, children)}</CheckboxItem>
)

/** `MenubarRadioGroup` 안에서 하나만 고르는 항목. 앞에 체크 표시가 붙는다. */
export const MenubarRadioItem = ({ children, ...props }: ComponentProps<typeof RadioItem>): ReactElement => (
  <RadioItem {...props}>{withParts(TICK, children)}</RadioItem>
)

export { MenubarGroup, MenubarGroupLabel, MenubarItem, MenubarMenu, MenubarRadioGroup, MenubarSeparator, MenubarShortcut, MenubarSub, MenubarSubTrigger }
