import { useMemo, type ComponentProps, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Tokens } from './tokens'
import { Toggle, Toolbar as Root, ToolbarButton as Button, ToolbarGroup as Group, ToolbarInput as Input, ToolbarLink as Link, ToolbarSeparator as Separator } from './sdk/toolbar'

const R = '[data-tobi=toolbar]'
const I = '[data-tobi=toolbar-item]'
const F = '[data-tobi=toolbar-input]'
const S = '[data-tobi=toolbar-separator]'
// 캡슐 하나가 유리다 (버튼 묶음과 같은 판). 안의 단추는 유리 없이 지나갈 때만 옅게 칠하고, 눌린 토글은 강조색으로 찬다
// 아이콘만 있는 단추도 44pt 정사각형이다. 구분선은 막대를 가로지른다: 가로 막대에서는 세로 선
const CSS = `${R}{display:inline-flex;align-items:center;gap:4px;box-sizing:border-box;max-width:100%;padding:4px;border-radius:var(--toolbar-radius,999px);color:var(--tobi-ink);--glass-tint:var(--tobi-tint);--glass-bevel:12;--glass-depth:20;--glass-blur:6;--glass-shadow:inset 0 0 0 1px var(--tobi-line),0 8px 22px -12px rgb(0 0 0/.4);background-color:var(--glass-tint);box-shadow:var(--glass-shadow)}${R}[data-orientation=vertical]{flex-direction:column;border-radius:var(--toolbar-radius,26px)}[data-tobi=toolbar-group]{display:inline-flex;align-items:center;gap:4px}[data-tobi=toolbar-group][data-orientation=vertical]{flex-direction:column}${I}{appearance:none;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;flex:none;min-width:44px;min-height:44px;margin:0;padding:0 14px;border:0;border-radius:999px;background:none;font:inherit;font-size:14px;font-weight:600;line-height:1;color:inherit;text-decoration:none;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color var(--tobi-dur-1,.15s),color var(--tobi-dur-1,.15s)}${I}:has(>svg:only-child){padding:0}${I} svg{flex:none;width:20px;height:20px}${I}:hover{background:color-mix(in srgb,var(--tobi-ink) 9%,transparent)}${I}:focus-visible,${F}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:-2px}${I}[data-pressed]{color:var(--tobi-on-accent);background:color-mix(in srgb,var(--tobi-accent) 82%,#000)}${I}[data-disabled]{opacity:.45;cursor:not-allowed}${F}{box-sizing:border-box;min-width:0;width:var(--toolbar-input-width,160px);min-height:44px;margin:0;padding:0 16px;border:1px solid var(--tobi-edge);border-radius:999px;background:var(--tobi-well);font:inherit;font-size:16px;color:inherit;outline:none}${F}::placeholder{color:var(--tobi-soft);opacity:1}${F}[data-disabled]{opacity:.55}${S}{flex:none;align-self:stretch;margin:8px 2px;background:var(--tobi-edge)}${S}[data-orientation=vertical]{width:1px}${S}[data-orientation=horizontal]{height:1px;margin:2px 8px}@media (prefers-reduced-motion:reduce){${I}{transition:none}}@media (prefers-reduced-transparency:reduce){${R}{background-color:Canvas}${F}{background:Canvas}}@media (forced-colors:active){${R}{border:1px solid CanvasText}${I}[data-pressed]{background:Highlight;color:HighlightText}${F}{border-color:CanvasText}${S}{background:CanvasText}}`

export type ToolbarProps = Omit<ComponentProps<typeof Root>, 'aria-label'> & {
  /** 막대가 무엇을 하는가 (예: "Text formatting"). 막대의 이름이다. */
  label: string
  /** 캡슐 유리. 기본 켜짐. */
  glass?: boolean | Partial<GlassOptions>
}

/**
 * 단추·토글·링크·입력칸을 한 유리 캡슐에 담은 도구 막대. 탭 자리는 하나, 화살표로 옮겨 다닌다.
 * 동작(`role="toolbar"`, 화살표와 Home·End, RTL, 마지막 자리 기억, 꺼진 항목에도 초점)은 UI SDK의 Toolbar.
 */
export function Toolbar({ label, glass = true, ref, ...props }: ToolbarProps): ReactElement {
  const options = useMemo(() => (typeof glass === 'object' ? glass : {}), [glass])
  const local = useGlass<HTMLDivElement>(options)
  const merged = useMergedRef(ref, local)
  return (
    <>
      <Tokens />
      <Style name="toolbar" css={CSS} />
      <Root aria-label={label} {...props} data-tobi="toolbar" ref={glass ? merged : ref} />
    </>
  )
}

/** 막대의 단추. 아이콘만 있으면 `aria-label`로 이름을 준다. */
export const ToolbarButton = (props: ComponentProps<typeof Button>): ReactElement => <Button {...props} data-tobi="toolbar-item" />

/** 켜고 끄는 단추 (굵게, 기울임). `aria-pressed`와 막대 안의 화살표는 UI SDK의 Toggle이 막대에 들어와 맡는다. */
export const ToolbarToggle = (props: ComponentProps<typeof Toggle>): ReactElement => <Toggle {...props} data-tobi="toolbar-item" />

/** 막대 안의 링크. */
export const ToolbarLink = (props: ComponentProps<typeof Link>): ReactElement => <Link {...props} data-tobi="toolbar-item" />

/** 막대 안의 글 입력칸 (오목한 우물). 화살표는 글자 사이를 움직이고, 끝에서만 다음 항목으로 넘어간다. */
export const ToolbarInput = (props: ComponentProps<typeof Input>): ReactElement => <Input {...props} data-tobi="toolbar-input" />

/** 관련된 항목 묶음 (`role="group"`). 이름은 `aria-label`로 준다. */
export const ToolbarGroup = (props: ComponentProps<typeof Group>): ReactElement => <Group {...props} data-tobi="toolbar-group" />

/** 묶음 사이의 가는 선. 막대를 가로지른다. */
export const ToolbarSeparator = (props: ComponentProps<typeof Separator>): ReactElement => <Separator {...props} data-tobi="toolbar-separator" />
