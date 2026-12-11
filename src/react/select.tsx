import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { PressOptions } from '../dom/press'
import { CHECK, POPUP_AWAY, POPUP_BOX, popupItems } from '../dom/skins/popup'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import {
  Select,
  SelectContent as Content,
  SelectGroup,
  SelectGroupLabel,
  SelectItem as Item,
  SelectItemIndicator,
  SelectLabel,
  SelectSeparator,
  SelectTrigger as Trigger,
  SelectValue,
} from './sdk/select'
import { mapChildren, Tokens } from './tokens'

const T = '[data-tobi=select]'
const C = '[data-tobi=select-list]'
// 닫힌 셀렉트는 유리 알약 버튼(오른쪽 꺾쇠), 열리면 메뉴와 같은 유리판에 체크 표시
const CSS = `${T}{appearance:none;border:0;font:inherit;display:inline-flex;align-items:center;justify-content:space-between;gap:12px;min-width:200px;height:46px;padding:0 14px 0 18px;border-radius:999px;font-size:15px;font-weight:600;color:var(--tobi-ink);cursor:pointer;--glass-tint:var(--tobi-tint);--glass-bevel:10;--glass-depth:18;--glass-blur:4;--glass-shadow:inset 0 0 0 1px var(--tobi-line)}${T}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:3px}${T}[data-disabled]{opacity:.5;cursor:not-allowed}${T}>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}${T} [data-placeholder]{color:var(--tobi-soft)}${T} svg,${C} svg{width:17px;height:17px;flex:none;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}${T} svg{color:var(--tobi-soft)}${C}{${POPUP_BOX};min-width:var(--anchor-width,200px)}${C}:is([data-starting-style],[data-ending-style]){${POPUP_AWAY}}${popupItems(`${C} [role=option]`)}${C} [data-slot$=indicator]{margin-inline-start:auto;color:var(--tobi-accent);display:grid}${C} [data-slot$=label]{padding:8px 12px 4px;font-size:13px;color:var(--tobi-soft)}${C} [data-slot$=separator]{height:1px;margin:6px 8px;background:color-mix(in srgb,var(--tobi-ink) 14%,transparent)}@media (prefers-reduced-motion:reduce){${C}{transition:opacity .15s}${C}:is([data-starting-style],[data-ending-style]){scale:1}}@media (forced-colors:active){${T},${C}{border:1px solid CanvasText}}`

const CHEVRON = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 9l6 6 6-6" />
  </svg>
)

const TICK = (
  <SelectItemIndicator>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={CHECK} />
    </svg>
  </SelectItemIndicator>
)

export type SelectTriggerProps = ComponentProps<typeof Trigger> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
  /** 젤 같은 누름. 기본 켜짐, `false`면 끈다. */
  press?: boolean | Partial<PressOptions>
}

/** 닫힌 셀렉트: 고른 값(없으면 `SelectValue`가 저절로 들어간다)과 꺾쇠가 있는 유리 버튼. */
export function SelectTrigger({ glass, press = true, ref, children, ...props }: SelectTriggerProps): ReactElement {
  const merged = useMergedRef(ref, useGlass<HTMLButtonElement>(glass, press))
  return (
    <>
      <Tokens />
      <Style name="select" css={CSS} />
      <Trigger {...props} data-tobi="select" ref={merged}>
        {mapChildren(children ?? <SelectValue />, (node) => (
          <>
            {node}
            {CHEVRON}
          </>
        ))}
      </Trigger>
    </>
  )
}

export type SelectContentProps = ComponentProps<typeof Content> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
}

/**
 * 고를 수 있는 값들의 유리판. 동작(화살표, 첫 글자로 찾기, 여럿 고르기, 폼 값, `Field`와의 이음)은 UI SDK의 Select.
 */
export function SelectContent({ glass, ref, sideOffset = 8, ...props }: SelectContentProps): ReactElement {
  const merged = useMergedRef(ref, useGlass<HTMLDivElement>(glass))
  return (
    <>
      <Style name="select" css={CSS} />
      <Content sideOffset={sideOffset} {...props} data-tobi="select-list" ref={merged} />
    </>
  )
}

/** 값 하나. 고른 것에는 끝에 체크 표시가 붙는다. */
export function SelectItem({ children, ...props }: ComponentProps<typeof Item>): ReactElement {
  return (
    <Item {...props}>
      {mapChildren(children, (node) => (
        <>
          {node}
          {TICK}
        </>
      ))}
    </Item>
  )
}


export { Select, SelectGroup, SelectGroupLabel, SelectLabel, SelectSeparator, SelectValue }
