import { useEffect, useMemo, useRef, useState, type ComponentProps, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { CHECK, POPUP_AWAY, POPUP_BOX, popupItems } from '../dom/skins/popup'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Listbox, ListboxItem, ListboxItemIndicator, Popover, PopoverContent, PopoverTrigger } from './sdk/time-picker'
import { Tokens } from './tokens'

const B = '[data-tobi=time-picker-trigger]'
const C = '[data-tobi=time-picker-popup]'
const L = '[data-tobi=time-picker-list]'
// 닫힌 칸은 오목한 우물(글을 읽어야 한다), 열면 메뉴·셀렉트와 같은 유리판에 시각 목록. 고른 시각은 강조색과 체크.
// 목록은 스스로 스크롤한다: 판이 화면 높이를 넘지 않고, 고른 줄이 처음부터 보인다(UI SDK의 keepInView)
const CSS = `${B}{appearance:none;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:space-between;gap:10px;width:var(--time-picker-width,10em);max-width:100%;min-height:46px;margin:0;padding:0 13px;border:1px solid var(--tobi-edge);border-radius:var(--field-radius,14px);background:var(--tobi-well);font:inherit;font-size:16px;color:var(--tobi-ink);font-variant-numeric:tabular-nums;text-align:start;cursor:pointer;transition:border-color var(--tobi-dur-1,.15s),box-shadow var(--tobi-dur-1,.15s)}${B}:is(:focus-visible,[data-open]){outline:none;border-color:var(--tobi-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--tobi-accent) 30%,transparent)}${B}:disabled{opacity:.55;cursor:not-allowed}${B} [data-placeholder]{color:var(--tobi-soft)}${B} svg,${L} svg{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}${B} svg{color:var(--tobi-soft)}${C}{${POPUP_BOX};min-width:max(var(--anchor-width,0px),10em);font-variant-numeric:tabular-nums}${C}:is([data-starting-style],[data-ending-style]){${POPUP_AWAY}}${L}{max-height:min(264px,calc(var(--available-height,280px) - 12px));overflow:auto}${popupItems(`${L} [role=option]`)}${L} [role=option]{min-height:44px;cursor:pointer}${L} [role=option]:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:-2px}${L} [data-selected]{color:var(--tobi-accent);font-weight:700}${L} [data-slot$=indicator]{margin-inline-start:auto;display:grid}@media (prefers-reduced-motion:reduce){${B},${L} [role=option]{transition:none}${C}{transition:opacity .15s}${C}:is([data-starting-style],[data-ending-style]){scale:1}}@media (prefers-reduced-transparency:reduce){${B}{background:Canvas}}@media (forced-colors:active){${B},${C}{border:1px solid CanvasText}${B}:is(:focus-visible,[data-open]){outline:2px solid Highlight}${L} [data-selected]{color:Highlight}}`

const CLOCK = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </svg>
)

const TICK = (
  <ListboxItemIndicator>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={CHECK} />
    </svg>
  </ListboxItemIndicator>
)

/** `"9:30"`, `"14:05:00"` → 하루의 몇째 분. 시각이 아니면 undefined. */
const minutesOf = (time: string | null | undefined): number | undefined => {
  const m = /^(\d{1,2}):(\d{2})/.exec(time ?? '')
  return m ? Number(m[1]) * 60 + Number(m[2]) : undefined
}

const pad = (n: number): string => String(n).padStart(2, '0')

/** 시각을 그 언어의 시계로 쓴다. 엔진마다 다른 오전/오후 앞 공백(좁은 공백)은 보통 공백으로: 서버와 브라우저의 글이 같아야 한다 */
function formatter(locale: string, cycle?: 12 | 24): (time: string) => string {
  const options: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit', timeZone: 'UTC', hourCycle: cycle === 12 ? 'h12' : cycle === 24 ? 'h23' : undefined }
  let format: Intl.DateTimeFormat
  try {
    format = new Intl.DateTimeFormat(locale, options)
  } catch {
    // 페이지의 lang이 Intl이 받지 않는 꼴(en_US …)이면 영어
    format = new Intl.DateTimeFormat('en-US', options)
  }
  return (time) => {
    const at = minutesOf(time)
    return at === undefined ? time : format.format(Date.UTC(2000, 0, 1, 0, at)).replace(/\s/g, ' ')
  }
}

export type TimePickerProps = Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange' | 'children' | 'placeholder'> & {
  /** 고른 시각 `"14:30"`, 없으면 null. 주면 제어된다. */
  value?: string | null
  /** 처음 시각. 폼을 되돌리면 이리로 간다. */
  defaultValue?: string | null
  /** 목록에서 시각을 고를 때. */
  onValueChange?: (value: string) => void
  /** 목록의 간격(분). 기본 30. */
  step?: number
  /** 목록의 첫 시각. 기본 `"00:00"`. */
  min?: string
  /** 목록의 마지막 시각(넘지 않는다). 기본 `"23:59"`. */
  max?: string
  /** 12시간제나 24시간제. 기본은 언어를 따른다. */
  hourCycle?: 12 | 24
  /** 시각을 쓰는 언어. 기본은 페이지의 `lang`. */
  locale?: string
  /** 폼에 보낼 이름. */
  name?: string
  /** 칸이 `<form>` 밖에 있을 때 그 폼의 id. */
  form?: string
  disabled?: boolean
  /** 아무것도 고르지 않았을 때 칸의 글. 기본 "Choose a time". */
  placeholder?: string
  /** 목록 판의 유리 옵션. */
  glass?: Partial<GlassOptions>
}

/**
 * 정해진 간격의 시각 가운데 하나를 고르는 칸. 오목한 칸을 누르면(Enter, Space) 유리판에 시각 목록이 뜨고,
 * 위아래 화살표·Home·End·글자로 옮겨 Enter나 누름으로 고른다. Esc는 그대로 닫는다. 닫히면 초점은 칸으로 돌아온다.
 * 동작은 UI SDK의 Popover(자리, 초점, 닫기)와 Listbox(목록 키, 고른 줄 보이기). 폼 값은 `"14:30"`.
 */
export function TimePicker({
  value,
  defaultValue = null,
  onValueChange,
  step = 30,
  min,
  max,
  hourCycle,
  locale,
  name,
  form,
  disabled,
  placeholder = 'Choose a time',
  glass,
  'aria-label': label,
  ref,
  ...props
}: TimePickerProps): ReactElement {
  const [inner, setInner] = useState(defaultValue)
  const [open, setOpen] = useState(false)
  // 서버와 첫 렌더는 영어: 페이지 언어는 붙은 뒤에 읽는다 (수화가 어긋나지 않는다)
  const [lang, setLang] = useState<string>()
  const root = useRef<HTMLDivElement>(null)
  const hidden = useRef<HTMLInputElement>(null)
  // 미리 찾기로 친 글과 마지막으로 친 때 (Space가 찾기를 잇는지 고르기를 하는지 가른다)
  const search = useRef({ text: '', at: -Infinity })
  const merged = useMergedRef(ref, root)
  const popup = useGlass<HTMLDivElement>(glass)
  const current = value !== undefined ? value : inner
  const format = useMemo(() => formatter(locale ?? lang ?? 'en-US', hourCycle), [locale, lang, hourCycle])
  const times = useMemo(() => {
    const list: string[] = []
    const end = minutesOf(max) ?? 1439
    for (let at = minutesOf(min) ?? 0; at <= end && list.length < 1440; at += Math.max(1, step)) list.push(`${pad(Math.floor(at / 60) % 24)}:${pad(at % 60)}`)
    return list
  }, [min, max, step])

  useEffect(() => {
    setLang(root.current?.closest('[lang]')?.getAttribute('lang') ?? undefined)
    // 숨은 칸의 값은 React가 쥐고 있어 폼 되돌리기가 바꾸지 못한다: 직접 처음 값으로
    const owner = hidden.current?.form
    const reset = (): void => setInner(defaultValue)
    owner?.addEventListener('reset', reset)
    return () => owner?.removeEventListener('reset', reset)
  }, [defaultValue])

  const text = current ? format(current) : ''
  const listName = label ?? placeholder
  return (
    <>
      <Tokens />
      <Style name="time-picker" css={CSS} />
      <div {...props} ref={merged} data-tobi="time-picker">
        <Popover open={open} onOpenChange={(next) => setOpen(next)}>
          {/* 이름에 고른 시각을 함께 둔다: "Start, 9:30 AM" */}
          <PopoverTrigger data-tobi="time-picker-trigger" aria-label={label && (text ? `${label}, ${text}` : label)} disabled={disabled}>
            <span data-tobi="time-picker-value" data-placeholder={text ? undefined : ''}>
              {text || placeholder}
            </span>
            {CLOCK}
          </PopoverTrigger>
          <PopoverContent data-tobi="time-picker-popup" aria-label={listName} align="start" sideOffset={8} ref={popup}>
            <Listbox<string, false>
              aria-label={listName}
              multiple={false}
              value={current}
              onValueChange={(next: string | null) => {
                if (next === null) return
                if (value === undefined) setInner(next)
                onValueChange?.(next)
              }}
              // 화살표는 옮기기만, Enter·Space·누름이 고른다: 고르면 판이 닫히므로
              activation="manual"
              data-tobi="time-picker-list"
              onKeyDown={(event) => {
                // UI SDK의 미리 찾기는 0.5초 안의 글자를 이어 붙이고, Space는 이어 붙인 글이 아직 맞을 때만 찾기를 잇는다("9:30 A").
                // 그때는 고르지 않으니 닫지 않는다. 맞지 않으면 Space가 고르고 닫는다
                const typed = event.timeStamp - search.current.at < 500 ? search.current.text : ''
                if (event.key.length === 1) search.current = { text: typed + event.key, at: event.timeStamp }
                const searching = event.key === ' ' && typed !== '' && times.some((time) => format(time).toLowerCase().startsWith(`${typed} `.toLowerCase()))
                if (event.key === 'Enter' || (event.key === ' ' && !searching)) setOpen(false)
              }}
              onClick={(event) => {
                if ((event.target as Element).closest('[role=option]:not([aria-disabled=true])')) setOpen(false)
              }}
            >
              {times.map((time) => (
                <ListboxItem key={time} value={time} data-tobi="time-picker-option">
                  {format(time)}
                  {TICK}
                </ListboxItem>
              ))}
            </Listbox>
          </PopoverContent>
        </Popover>
        {name && <input ref={hidden} type="hidden" name={name} form={form} value={current ?? ''} disabled={disabled} />}
      </div>
    </>
  )
}
