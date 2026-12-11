import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { PressOptions } from '../dom/press'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Toggle as Root, ToggleGroup as Group } from './sdk/toggle'
import { Tokens } from './tokens'

const T = '[data-tobi=toggle]'
// 템플릿의 .chip / .btn: 평소엔 맑은 유리 알약, 눌린 동안 강조색 유리에 흰 글자
const CSS = `${T}{appearance:none;box-sizing:border-box;margin:0;border:0;font:inherit;display:inline-flex;align-items:center;justify-content:center;gap:8px;height:var(--toggle-height,40px);padding:0 18px;border-radius:999px;font-size:14px;font-weight:600;line-height:1;color:var(--tobi-ink);cursor:pointer;-webkit-tap-highlight-color:transparent;--glass-tint:var(--tobi-tint);--glass-bevel:10;--glass-depth:18;--glass-blur:4;--glass-shadow:inset 0 0 0 1px var(--tobi-line),0 6px 18px -10px rgb(0 0 0/.35)}${T}[data-pressed]{color:var(--tobi-on-accent);--glass-tint:color-mix(in srgb,color-mix(in srgb,var(--tobi-accent) 76%,#000) 96%,transparent)}${T}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:3px}${T}[data-disabled]{opacity:.5;cursor:not-allowed}[data-tobi=toggle-group]{display:inline-flex;flex-wrap:wrap;gap:8px}[data-tobi=toggle-group][data-orientation=vertical]{flex-direction:column;align-items:flex-start}@media (forced-colors:active){${T}[data-pressed]{background:Highlight!important;color:HighlightText}}`

export type ToggleProps = ComponentProps<typeof Root> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
  /** 젤 같은 누름. 기본 켜짐, `false`면 끈다. */
  press?: boolean | Partial<PressOptions>
}

/**
 * 켜고 끄는 버튼 (템플릿의 칩). 동작(`aria-pressed`, 키보드, 그룹 안의 화살표)은 UI SDK의 Toggle,
 * 겉모습은 유리 알약: 눌린 동안 강조색이 차오른다.
 */
export function Toggle({ glass, press = true, ref, ...props }: ToggleProps): ReactElement {
  const local = useGlass<HTMLButtonElement>(glass, press)
  const merged = useMergedRef(ref, local)
  return (
    <>
      <Tokens />
      <Style name="toggle" css={CSS} />
      <Root {...props} data-tobi="toggle" ref={merged} />
    </>
  )
}

export type ToggleGroupProps<T extends string = string> = Parameters<typeof Group<T>>[0]

/** 토글 여러 개를 한 줄로 묶는다. 하나만 고르기(기본)와 여럿 고르기(`multiple`), 화살표로 옮겨 다니기. */
export function ToggleGroup<T extends string = string>(props: ToggleGroupProps<T>): ReactElement {
  return (
    <>
      <Style name="toggle" css={CSS} />
      <Group<T> {...props} data-tobi="toggle-group" />
    </>
  )
}
