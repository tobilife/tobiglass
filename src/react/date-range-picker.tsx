import { useEffect, useState, type ComponentProps, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { PressOptions } from '../dom/press'
import { POPUP_AWAY, POPUP_BOX } from '../dom/skins/popup'
import { WELL_CSS } from '../dom/skins/well'
import { useGlass } from './use-glass'
import { lightCss, Style } from './parts'
import {
  CalendarGrid as Grid,
  CalendarHeading as Heading,
  CalendarNext as Next,
  CalendarPrevious as Previous,
  DatePicker as Root,
  DatePickerContent as Content,
  DatePickerInput as Input,
  DatePickerPreset as Preset,
  DatePickerTrigger as Trigger,
} from './sdk/date-range-picker'
import { Tokens } from './tokens'

const R = '[data-tobi=date-range-picker]'
const B = '[data-tobi=date-range-picker-trigger]'
const C = '[data-tobi=date-range-picker-calendar]'
const D = `${C} [data-slot=calendar-day]`
const S = '[data-tobi=date-range-picker-step]'
const P = '[data-tobi=date-range-picker-preset]'
// 두 칸(우물)과 둥근 유리 단추, 또는 범위를 적은 유리 알약 하나. 팝업 유리판에 달 둘(좁으면 아래로)과 미리 정한 범위.
// 범위는 양 끝이 둥근 강조색 띠: 논리 모서리라 RTL에서 뒤집힌다. 칸은 44pt
const CSS = `${R}{display:inline-flex;flex-wrap:wrap;align-items:center;gap:8px;max-width:100%}${lightCss(WELL_CSS, 'date-range-picker-input')}[data-tobi=date-range-picker-input]{width:auto;flex:1 1 8em;min-width:0}${B}{appearance:none;border:0;margin:0;padding:0;font:inherit;flex:none;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-width:44px;height:44px;border-radius:999px;color:var(--tobi-ink);cursor:pointer;-webkit-tap-highlight-color:transparent;--glass-tint:var(--tobi-tint);--glass-bevel:10;--glass-depth:16;--glass-blur:4;--glass-shadow:inset 0 0 0 1px var(--tobi-line)}${R}[data-variant=button] ${B}{padding-inline:14px 18px;font-weight:600;font-variant-numeric:tabular-nums}${B}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:3px}${B}[data-disabled]{opacity:.5;cursor:not-allowed}${B} svg{flex:none;width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}${C}{${POPUP_BOX};padding:14px;display:grid;gap:8px;max-width:calc(100vw - 24px)}${C}:is([data-starting-style],[data-ending-style]){${POPUP_AWAY}}[data-tobi=date-range-picker-nav]{display:flex;align-items:center;gap:4px}${C} [data-slot=calendar-heading]{flex:1;margin:0;font-size:16px;font-weight:700;text-align:center}:is(${S},${P}){appearance:none;flex:none;margin:0;padding:0;border:0;border-radius:999px;background:none;font:inherit;color:inherit;cursor:pointer;transition:background-color var(--tobi-dur-1,.15s)}${S}{display:grid;place-items:center;width:44px;height:44px}${S}:hover:not([data-disabled]),${D}:hover:not([data-disabled]){background:color-mix(in srgb,var(--tobi-ink) 9%,transparent)}${S}:focus-visible,${P}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px}${S}[data-disabled]{opacity:.35;cursor:not-allowed}${S} svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}${S}:dir(rtl) svg{scale:-1 1}[data-tobi=date-range-picker-months]{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 20px}${C} table{border-collapse:collapse;border-spacing:0}${C} th{height:32px;padding:0;font-size:12px;font-weight:600;color:var(--tobi-soft)}${D}{box-sizing:border-box;width:var(--calendar-cell,44px);height:var(--calendar-cell,44px);padding:0;text-align:center;border-radius:999px;font-variant-numeric:tabular-nums;cursor:pointer;outline:none;transition:background-color var(--tobi-dur-1,.15s),color var(--tobi-dur-1,.15s)}${D}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:1px}${D}[data-outside]{color:var(--tobi-soft)}${D}[data-today]{font-weight:700;text-decoration:underline 2px;text-underline-offset:4px}${D}[data-unavailable]{text-decoration:line-through}${D}[data-disabled]{opacity:.4;cursor:not-allowed}${D}[data-selected]{background:var(--tobi-accent);color:var(--tobi-on-accent);font-weight:700}${D}[data-range-middle]{background:color-mix(in srgb,var(--tobi-accent) 20%,transparent);color:var(--tobi-ink);font-weight:500;border-radius:0}${D}[data-range-start]:not([data-range-end]){border-start-end-radius:0;border-end-end-radius:0}${D}[data-range-end]:not([data-range-start]){border-start-start-radius:0;border-end-start-radius:0}[data-tobi=date-range-picker-presets]{display:flex;flex-wrap:wrap;gap:6px;padding-top:10px;border-top:1px solid var(--tobi-line)}${P}{min-height:44px;padding:0 16px;background:color-mix(in srgb,var(--tobi-ink) 8%,transparent);font-size:14px;font-weight:600}${P}[aria-pressed=true]{background:var(--tobi-accent);color:var(--tobi-on-accent)}${P}:disabled{opacity:.4;cursor:not-allowed}@media (prefers-reduced-motion:reduce){${C}{transition:opacity .15s}${C}:is([data-starting-style],[data-ending-style]){scale:1}${D},${S},${P}{transition:none}}@media (prefers-reduced-transparency:reduce){[data-tobi=date-range-picker-input]{background:Canvas}${C}{--glass-tint:Canvas}}@media (forced-colors:active){${C}{border:1px solid CanvasText}${B}{border:1px solid ButtonText}${D}:is([data-selected],[data-range-middle]),${P}[aria-pressed=true]{background:Highlight;color:HighlightText}${D}:focus-visible{outline-color:CanvasText}${S}[data-disabled],${D}[data-disabled]{color:GrayText}}`

const ICON = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
    <path d="M3.5 10h17M8 3v4M16 3v4M8 14.5h8" />
  </svg>
)

const chevron = (d: string): ReactElement => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
)

type RootProps = ComponentProps<typeof Root>

/** 미리 정한 범위 하나: 단추 글과 `[시작, 끝]` ISO 날짜. */
export type DateRangePreset = { label: string; value: [string, string] }

export type DateRangePickerProps = Omit<RootProps, 'mode' | 'children'> & {
  /** `fields`: 시작·끝 칸 둘과 둥근 유리 단추. `button`: 범위를 적은 유리 알약 하나. 기본 `fields`. */
  variant?: 'fields' | 'button'
  /** 시작 칸의 이름. 기본 "Start date". */
  startLabel?: string
  /** 끝 칸의 이름. 기본 "End date". */
  endLabel?: string
  /** `button`의 이름이자 비었을 때의 글. 기본 "Choose dates". */
  label?: string
  /** 달력 아래의 미리 정한 범위들 (예: 이번 주말). */
  presets?: DateRangePreset[]
  /** 이전·다음 달 단추의 이름. 기본 "Previous month", "Next month". */
  previousLabel?: string
  nextLabel?: string
  /** 팝업 유리판의 유리 옵션. */
  glass?: Partial<GlassOptions>
  /** 여는 단추의 젤 같은 누름. 기본 켜짐. */
  press?: boolean | Partial<PressOptions>
}

/** 범위를 사람이 읽는 글로 ("Oct 16 – 20, 2026"). 서버 Node의 가는 빈칸은 브라우저처럼 보통 빈칸으로 바꿔 수화가 맞게 한다 */
function rangeText(value: unknown, locale: string): string {
  if (!Array.isArray(value)) return ''
  const options = { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' } as const
  let format: Intl.DateTimeFormat
  try {
    format = new Intl.DateTimeFormat(locale, options)
  } catch {
    format = new Intl.DateTimeFormat('en-US', options)
  }
  // ISO 날짜만 있는 글은 UTC 자정으로 읽힌다
  return format.formatRange(new Date(String(value[0])), new Date(String(value[1]))).replace(/[\u2009\u202f]/g, ' ')
}

/**
 * 기간 고르기 (체크인·체크아웃, 보고 기간). 동작(쳐서 넣는 두 칸, 달력의 화살표와 PageUp·PageDown, 두 번 눌러 범위, Esc로 시작 지우기,
 * 팝업 열고 닫기와 초점 돌려주기, 미리 정한 범위, 시작·끝의 폼 값)은 UI SDK의 DatePicker(범위 모드).
 */
export function DateRangePicker({
  variant = 'fields',
  startLabel = 'Start date',
  endLabel = 'End date',
  label = 'Choose dates',
  presets,
  previousLabel = 'Previous month',
  nextLabel = 'Next month',
  glass,
  press = true,
  months,
  locale,
  ...props
}: DateRangePickerProps): ReactElement {
  // 단추 글의 언어: 서버와 첫 렌더는 영어(UI SDK와 같다), 붙은 뒤에는 페이지의 lang
  const [lang, setLang] = useState<string>()
  useEffect(() => setLang(document.documentElement.lang || undefined), [])
  const panel = useGlass<HTMLDivElement>(glass)
  const button = useGlass<HTMLButtonElement>(undefined, press)
  const count = Math.max(1, Math.floor(months ?? 2) || 1)
  return (
    <>
      <Tokens />
      <Style name="date-range-picker" css={CSS} />
      <Root {...props} locale={locale} months={count} mode="range" data-tobi="date-range-picker" data-variant={variant}>
        {(state) => {
          const text = rangeText(state.value, locale ?? lang ?? 'en-US')
          return (
            <>
              {variant === 'fields' && (
                <>
                  <Input aria-label={startLabel} data-tobi="date-range-picker-input" />
                  <span data-tobi="date-range-picker-dash" aria-hidden="true">
                    –
                  </span>
                  <Input end aria-label={endLabel} data-tobi="date-range-picker-input" />
                </>
              )}
              {/* 알약은 이름에 보이는 글을 그대로 담는다 (보이는 이름이 읽는 이름 안에 있어야 한다). 둥근 단추의 이름은 UI SDK가 고른 날짜로 붙인다 */}
              <Trigger {...(variant === 'button' ? { 'aria-label': text ? `${label}, ${text}` : label } : {})} data-tobi="date-range-picker-trigger" ref={button}>
                {ICON}
                {variant === 'button' && <span>{text || label}</span>}
              </Trigger>
              <Content sideOffset={10} data-tobi="date-range-picker-calendar" ref={panel}>
                <div data-tobi="date-range-picker-nav">
                  <Previous aria-label={previousLabel} data-tobi="date-range-picker-step">
                    {chevron('M15 5l-7 7 7 7')}
                  </Previous>
                  <Heading />
                  <Next aria-label={nextLabel} data-tobi="date-range-picker-step">
                    {chevron('M9 5l7 7-7 7')}
                  </Next>
                </div>
                <div data-tobi="date-range-picker-months">
                  {Array.from({ length: count }, (_, offset) => (
                    <Grid key={offset} offset={offset} />
                  ))}
                </div>
                {presets && presets.length > 0 && (
                  <div data-tobi="date-range-picker-presets">
                    {presets.map((preset) => (
                      <Preset key={preset.label} value={preset.value} data-tobi="date-range-picker-preset">
                        {preset.label}
                      </Preset>
                    ))}
                  </div>
                )}
              </Content>
            </>
          )
        }}
      </Root>
    </>
  )
}
