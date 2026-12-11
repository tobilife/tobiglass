import { useMemo, type ComponentProps, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { POPUP_AWAY, POPUP_BOX } from '../dom/skins/popup'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import {
  NavigationMenu as Root,
  NavigationMenuContent as Content,
  NavigationMenuItem as Item,
  NavigationMenuLink as Link,
  NavigationMenuList as List,
  type NavigationMenuProps as RootProps,
  NavigationMenuTrigger as Trigger,
} from './sdk/navigation-menu'
import { mapChildren, Tokens } from './tokens'

const L = '[data-tobi=navigation-menu-list]'
const V = `${L}[data-orientation=vertical]`
const TOP = `${L}>li>:is([data-tobi=navigation-menu-trigger],[data-tobi=navigation-menu-link])`
const P = '[data-tobi=navigation-menu-content]'
const A = `${P} [data-tobi=navigation-menu-link]`
const CH = '[data-tobi=navigation-menu-chevron]'
// 맨 위 줄은 유리 캡슐 (버튼 묶음과 같은 판), 열리는 판은 메뉴·팝오버와 같은 팝업 판. 지금 페이지는 더 짙게 칠한다
// 갈매기표는 아래를 보고 열리면 뒤집힌다. 세로 메뉴는 판이 글 끝 쪽에 열리니 그쪽을 본다 (RTL에서는 반대)
const CSS = `[data-tobi=navigation-menu]{color:var(--tobi-ink)}${L}{display:inline-flex;align-items:center;gap:2px;box-sizing:border-box;max-width:100%;margin:0;padding:4px;list-style:none;border-radius:var(--navigation-menu-radius,999px);--glass-tint:var(--tobi-tint);--glass-bevel:12;--glass-depth:20;--glass-blur:6;--glass-shadow:inset 0 0 0 1px var(--tobi-line),0 8px 22px -12px rgb(0 0 0/.4);background-color:var(--glass-tint);box-shadow:var(--glass-shadow)}${V}{flex-direction:column;align-items:stretch;border-radius:var(--navigation-menu-radius,24px)}${L}>li{display:flex;margin:0}${TOP}{appearance:none;box-sizing:border-box;display:inline-flex;flex:1;align-items:center;gap:6px;min-height:44px;margin:0;padding:0 16px;border:0;border-radius:999px;background:none;font:inherit;font-size:14px;font-weight:600;line-height:1;color:inherit;text-decoration:none;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color var(--tobi-dur-1,.15s)}${TOP}:hover,${TOP}[data-open],${A}:hover{background:color-mix(in srgb,var(--tobi-ink) 9%,transparent)}${TOP}[data-current],${A}[data-current]{background:color-mix(in srgb,var(--tobi-ink) 16%,transparent)}${TOP}:focus-visible,${A}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:-2px}${CH}{flex:none;width:14px;height:14px;margin-inline-end:-4px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;opacity:.7;transition:rotate var(--tobi-dur-2,.25s) cubic-bezier(.2,.7,.2,1)}${L}:not([data-orientation=vertical]) [data-open]>${CH}{rotate:180deg}${V} ${CH}{rotate:-90deg}${V} ${CH}:dir(rtl){rotate:90deg}${P}{${POPUP_BOX};padding:8px;width:var(--navigation-menu-width,max-content);max-width:min(420px,calc(100vw - 24px))}${P}:is([data-starting-style],[data-ending-style]){${POPUP_AWAY}}${P} :is(ul,ol){display:grid;gap:2px;margin:0;padding:0;list-style:none}${A}{display:grid;align-content:center;gap:2px;box-sizing:border-box;min-height:44px;padding:8px 12px;border-radius:12px;color:inherit;font-size:14px;font-weight:600;line-height:1.3;text-decoration:none;transition:background-color var(--tobi-dur-1,.15s)}${A} small{font-size:13px;font-weight:400;color:var(--tobi-soft)}@media (prefers-reduced-motion:reduce){${TOP},${A},${CH}{transition:none}${P}{transition:opacity .15s}${P}:is([data-starting-style],[data-ending-style]){scale:1}}@media (prefers-reduced-transparency:reduce){${L}{background-color:Canvas}}@media (forced-colors:active){${L},${P}{border:1px solid CanvasText}${TOP}[data-current],${A}[data-current]{background:Highlight;color:HighlightText}${CH}{stroke:CanvasText}}`

export type NavigationMenuProps = RootProps & {
  /** 탐색 영역의 이름. 기본 "Main". */
  label?: string
}

/**
 * 사이트 탐색 영역(`<nav>`): 맨 위 링크들과, 누르면 링크 판이 열리는 항목들.
 * 동작(APG 펼침 탐색: Tab은 열린 판 안으로, 화살표·Home·End, Esc로 닫고 돌아오기, 지나가면 열기, RTL)은 UI SDK의 NavigationMenu.
 */
export function NavigationMenu({ label = 'Main', ...props }: NavigationMenuProps): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="navigation-menu" css={CSS} />
      <Root aria-label={label} {...props} data-tobi="navigation-menu" />
    </>
  )
}

export type NavigationMenuListProps = ComponentProps<typeof List> & {
  /** 캡슐 유리. 기본 켜짐. */
  glass?: boolean | Partial<GlassOptions>
}

/** 맨 위 항목들의 목록 (`<ul>`), 유리 캡슐. 목록 역할은 명시한다 (WebKit은 list-style:none이면 버린다). */
export function NavigationMenuList({ glass = true, ref, ...props }: NavigationMenuListProps): ReactElement {
  const options = useMemo(() => (typeof glass === 'object' ? glass : {}), [glass])
  const local = useGlass<HTMLUListElement>(options)
  const merged = useMergedRef(ref, local)
  return <List role="list" {...props} data-tobi="navigation-menu-list" ref={glass ? merged : ref} />
}

/** 한 항목 (`<li>`): 링크 하나, 또는 단추와 그것이 여는 판. */
export const NavigationMenuItem = (props: ComponentProps<typeof Item>): ReactElement => <Item {...props} data-tobi="navigation-menu-item" />

const CHEVRON = (
  <svg data-tobi="navigation-menu-chevron" viewBox="0 0 24 24" aria-hidden="true">
    <path d="m6 9 6 6 6-6" />
  </svg>
)

/** 판을 여닫는 단추 (`aria-expanded`). 끝에 갈매기표가 붙는다. */
export function NavigationMenuTrigger({ children, ...props }: ComponentProps<typeof Trigger>): ReactElement {
  return (
    <Trigger {...props} data-tobi="navigation-menu-trigger">
      {mapChildren(children, (node) => (
        <>
          {node}
          {CHEVRON}
        </>
      ))}
    </Trigger>
  )
}

export type NavigationMenuContentProps = ComponentProps<typeof Content> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
}

/** 단추가 여는 링크 판. 메뉴·팝오버와 같은 팝업 유리판이다. 링크 목록은 `<ul>`로 담는다. */
export function NavigationMenuContent({ glass, ref, sideOffset = 8, ...props }: NavigationMenuContentProps): ReactElement {
  const local = useGlass<HTMLDivElement>(glass)
  const merged = useMergedRef(ref, local)
  return <Content sideOffset={sideOffset} {...props} data-tobi="navigation-menu-content" ref={merged} />
}

/** 링크. `current`는 지금 페이지를 `aria-current="page"`로 표시하고, 누르면 메뉴가 닫힌다. 판 안에서는 `<small>`로 한 줄 설명을 단다. */
export const NavigationMenuLink = (props: ComponentProps<typeof Link>): ReactElement => <Link {...props} data-tobi="navigation-menu-link" />
