import { useMemo, useState, type ComponentProps, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Calendar as Root, CalendarGrid as Grid, CalendarHeading as Heading, CalendarNext as Next, CalendarPrevious as Previous } from './sdk/calendar'
import { Tokens } from './tokens'

const K = '[data-tobi=calendar]'
const D = `${K} [data-slot=calendar-day]`
const S = '[data-tobi=calendar-step]'
// 판 하나에 머리(이전, 달 이름, 다음)와 달마다 표 하나. 칸은 44pt 원, 고른 날은 강조색, 범위는 양 끝이 둥근 띠(논리 모서리라 RTL에서 뒤집힌다)
const CSS = `${K}{box-sizing:border-box;display:inline-grid;gap:6px;max-width:100%;padding:12px;border-radius:var(--calendar-radius,22px);color:var(--tobi-ink);font-size:15px;--glass-tint:var(--tobi-panel);--glass-blur:14;--glass-bevel:12;--glass-depth:20;--glass-shadow:inset 0 0 0 1px var(--tobi-line),0 18px 44px -24px rgb(0 0 0/.45);background-color:var(--glass-tint);box-shadow:var(--glass-shadow)}[data-tobi=calendar-nav]{display:flex;align-items:center;gap:4px}${K} [data-slot=calendar-heading]{flex:1;margin:0;font-size:16px;font-weight:700;letter-spacing:-.01em;text-align:center}${S}{appearance:none;flex:none;display:grid;place-items:center;width:44px;height:44px;margin:0;padding:0;border:0;border-radius:999px;background:none;font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color var(--tobi-dur-1,.15s)}${S}:hover:not([data-disabled]){background:color-mix(in srgb,var(--tobi-ink) 9%,transparent)}${S}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px}${S}[data-disabled]{opacity:.35;cursor:not-allowed}${S} svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}${S}:dir(rtl) svg{scale:-1 1}[data-tobi=calendar-months]{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 24px}${K} table{border-collapse:collapse;border-spacing:0}${K} th{height:32px;padding:0;font-size:12px;font-weight:600;color:var(--tobi-soft)}${D}{box-sizing:border-box;width:var(--calendar-cell,44px);height:var(--calendar-cell,44px);padding:0;text-align:center;border-radius:999px;font-variant-numeric:tabular-nums;cursor:pointer;outline:none;transition:background-color var(--tobi-dur-1,.15s),color var(--tobi-dur-1,.15s)}${D}:hover:not([data-disabled]){background:color-mix(in srgb,var(--tobi-ink) 9%,transparent)}${D}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:1px}${D}[data-outside]{color:var(--tobi-soft)}${D}[data-today]{font-weight:700;text-decoration:underline 2px;text-underline-offset:4px}${D}[data-unavailable]{text-decoration:line-through}${D}[data-disabled]{opacity:.4;cursor:not-allowed}${D}[data-selected]{background:var(--tobi-accent);color:var(--tobi-on-accent);font-weight:700}${D}[data-range-middle]{background:color-mix(in srgb,var(--tobi-accent) 20%,transparent);color:var(--tobi-ink);font-weight:500;border-radius:0}${D}[data-range-start]:not([data-range-end]){border-start-end-radius:0;border-end-end-radius:0}${D}[data-range-end]:not([data-range-start]){border-start-start-radius:0;border-end-start-radius:0}@media (prefers-reduced-motion:reduce){${D},${S}{transition:none}}@media (prefers-reduced-transparency:reduce){${K}{--glass-tint:Canvas}}@media (forced-colors:active){${K}{border:1px solid CanvasText}${S}{color:ButtonText}${S}[data-disabled]{color:GrayText}${D}:is([data-selected],[data-range-middle]){background:Highlight;color:HighlightText}${D}:focus-visible{outline-color:CanvasText}${D}[data-disabled]{color:GrayText}}`

const chevron = (d: string): ReactElement => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
)

type RootProps = ComponentProps<typeof Root>
type Value = RootProps['value']

export type CalendarProps = Omit<RootProps, 'children'> & {
  /** 주면 고른 날짜를 이 이름의 숨은 칸으로 폼에 보낸다 (ISO 날짜, 범위와 여러 날은 날마다 하나씩). */
  name?: string
  /** 이전 달 단추의 이름. 기본 "Previous month". */
  previousLabel?: string
  /** 다음 달 단추의 이름. 기본 "Next month". */
  nextLabel?: string
  /** 유리판으로 그린다. 기본은 옅은 판. */
  glass?: boolean | Partial<GlassOptions>
}

/** 값을 날짜 목록으로: 한 날, 여러 날, 범위 모두 */
const dates = (value: Value): string[] => (value == null ? [] : typeof value === 'string' ? [value] : [...value])

/**
 * 페이지에 놓이는 달력. 동작(한 탭 자리, 화살표·Home·End·PageUp·PageDown, 한 날·여러 날·범위 고르기, Esc로 범위 시작 지우기,
 * 로캘에 맞는 주의 첫날, 읽어 주기)은 UI SDK의 Calendar. `months`만큼 달을 나란히 그리고, 좁으면 아래로 내린다.
 */
export function Calendar({ name, previousLabel = 'Previous month', nextLabel = 'Next month', glass = false, months, onValueChange, ref, ...props }: CalendarProps): ReactElement {
  // 숨은 칸에 넣을 값: 제어하면 value, 아니면 바뀔 때마다 따라 적는다 (value를 빼서 넘기지 않는다: 제어 여부가 바뀐다)
  const [own, setOwn] = useState<Value>(props.defaultValue ?? null)
  const options = useMemo(() => (typeof glass === 'object' ? glass : {}), [glass])
  const local = useGlass<HTMLDivElement>(options)
  const merged = useMergedRef(ref, local)
  const count = Math.max(1, Math.floor(months ?? 1) || 1)
  return (
    <>
      <Tokens />
      <Style name="calendar" css={CSS} />
      <Root
        {...props}
        months={count}
        onValueChange={(next, details) => {
          onValueChange?.(next, details)
          if (!details.canceled) setOwn(next)
        }}
        data-tobi="calendar"
        ref={glass ? merged : ref}
      >
        <div data-tobi="calendar-nav">
          <Previous aria-label={previousLabel} data-tobi="calendar-step">
            {chevron('M15 5l-7 7 7 7')}
          </Previous>
          <Heading />
          <Next aria-label={nextLabel} data-tobi="calendar-step">
            {chevron('M9 5l7 7-7 7')}
          </Next>
        </div>
        <div data-tobi="calendar-months">
          {Array.from({ length: count }, (_, offset) => (
            <Grid key={offset} offset={offset} />
          ))}
        </div>
        {name && dates(props.value === undefined ? own : props.value).map((date, index) => <input key={index} type="hidden" name={name} value={date} disabled={props.disabled} />)}
      </Root>
    </>
  )
}
