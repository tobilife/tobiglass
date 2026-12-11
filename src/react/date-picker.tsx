import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { PressOptions } from '../dom/press'
import { POPUP_AWAY, POPUP_BOX } from '../dom/skins/popup'
import { WELL_CSS } from '../dom/skins/well'
import { useGlass } from './use-glass'
import { lightCss, Style, useMergedRef } from './parts'
import { DatePicker as Root, DatePickerContent as Content, DatePickerHint, DatePickerInput as Input, DatePickerTrigger as Trigger } from './sdk/date-picker'
import { Tokens } from './tokens'

const R = '[data-tobi=date-picker]'
const B = '[data-tobi=date-picker-trigger]'
const C = '[data-tobi=date-picker-calendar]'
// 칸은 오목한 우물, 달력 단추는 둥근 유리, 달력은 팝업 유리판: 고른 날은 강조색, 오늘은 밑줄, 다른 달은 흐리게
const CSS = `${R}{display:inline-flex;flex-wrap:wrap;align-items:center;gap:8px;max-width:100%}${lightCss(WELL_CSS, 'date-picker-input')}[data-tobi=date-picker-input]{width:auto;flex:1 1 9em;min-width:0}${B}{appearance:none;border:0;margin:0;font:inherit;flex:none;display:inline-grid;place-items:center;width:44px;height:44px;border-radius:999px;color:var(--tobi-ink);cursor:pointer;--glass-tint:var(--tobi-tint);--glass-bevel:10;--glass-depth:16;--glass-blur:4;--glass-shadow:inset 0 0 0 1px var(--tobi-line)}${B}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:3px}${B}[data-disabled]{opacity:.5;cursor:not-allowed}${B} svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}${R} [data-slot=date-picker-hint]{flex-basis:100%;font-size:13px;color:var(--tobi-soft)}${C}{${POPUP_BOX};padding:14px;display:grid;gap:8px;justify-items:center}${C}:is([data-starting-style],[data-ending-style]){${POPUP_AWAY}}${C} table{border-collapse:separate;border-spacing:2px}${C} [data-slot$=-heading]{font-weight:700;text-align:center}${C} :is([data-slot$=-previous],[data-slot$=-next]){appearance:none;border:0;background:none;font:inherit;color:inherit;width:34px;height:34px;border-radius:999px;cursor:pointer}${C} :is([data-slot$=-previous],[data-slot$=-next]):hover{background:color-mix(in srgb,var(--tobi-ink) 9%,transparent)}${C} :is([data-slot$=-previous],[data-slot$=-next])[data-disabled]{opacity:.35;cursor:not-allowed}${C} [data-slot$=-weekday]{font-size:12px;font-weight:600;color:var(--tobi-soft);padding:4px 0;text-align:center}${C} [data-slot$=-day]{appearance:none;border:0;background:none;font:inherit;color:inherit;width:36px;height:36px;border-radius:999px;font-size:14px;font-variant-numeric:tabular-nums;cursor:pointer;outline:none}${C} [data-slot$=-day]:hover{background:color-mix(in srgb,var(--tobi-ink) 9%,transparent)}${C} [data-slot$=-day]:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:1px}${C} [data-slot$=-day][data-today]{text-decoration:underline 2px;text-underline-offset:4px}${C} [data-slot$=-day][data-outside]{color:var(--tobi-soft)}${C} [data-slot$=-day]:is([data-disabled],[data-unavailable]){opacity:.4;cursor:not-allowed;text-decoration:line-through}${C} [data-slot$=-day][data-selected]{background:var(--tobi-accent);color:#fff;font-weight:700}@media (prefers-reduced-motion:reduce){${C}{transition:opacity .15s}${C}:is([data-starting-style],[data-ending-style]){scale:1}}@media (forced-colors:active){${C}{border:1px solid CanvasText}${C} [data-slot$=-day][data-selected]{background:Highlight;color:HighlightText}${B}{border:1px solid ButtonText}}`

const ICON = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </svg>
)

export type DatePickerProps = ComponentProps<typeof Root>

/**
 * 날짜 고르기. 동작(쳐서 넣기, 달력의 화살표와 PageUp·PageDown, 고를 수 없는 날, 폼 값, 읽어 주기)은 UI SDK의 DatePicker.
 * 칸은 `DatePickerInput`, 달력 단추는 `DatePickerTrigger`, 달력은 `DatePickerContent`(비워 두면 달력을 그려 준다).
 */
export function DatePicker(props: DatePickerProps): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="date-picker" css={CSS} />
      <Root {...props} data-tobi="date-picker" />
    </>
  )
}

/** 날짜를 쳐서 넣는 칸. `Input`과 같은 오목한 칸이다. */
export const DatePickerInput = (props: ComponentProps<typeof Input>): ReactElement => <Input {...props} data-tobi="date-picker-input" />

export type DatePickerTriggerProps = ComponentProps<typeof Trigger> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
  /** 젤 같은 누름. 기본 켜짐, `false`면 끈다. */
  press?: boolean | Partial<PressOptions>
}

/** 달력을 여는 둥근 유리 단추. 안이 비면 달력 그림을 넣는다 (이름은 UI SDK가 고른 날짜로 붙인다). */
export function DatePickerTrigger({ glass, press = true, ref, children, ...props }: DatePickerTriggerProps): ReactElement {
  const merged = useMergedRef(ref, useGlass<HTMLButtonElement>(glass, press))
  return (
    <Trigger {...props} data-tobi="date-picker-trigger" ref={merged}>
      {children ?? ICON}
    </Trigger>
  )
}

export type DatePickerContentProps = ComponentProps<typeof Content> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
}

/** 달력이 뜨는 유리판. */
export function DatePickerContent({ glass, ref, ...props }: DatePickerContentProps): ReactElement {
  const merged = useMergedRef(ref, useGlass<HTMLDivElement>(glass))
  return <Content {...props} data-tobi="date-picker-calendar" ref={merged} />
}

export { DatePickerHint }
