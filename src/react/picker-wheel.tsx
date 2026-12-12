import { useEffect, useRef, useState, type ComponentProps, type ReactElement } from 'react'

import { Style, useMergedRef } from './parts'
import { createListboxController, Listbox, ListboxItem, type ListboxOptions } from './sdk/picker-wheel'
import { Tokens } from './tokens'

const W = '[data-tobi=picker-wheel]'
const O = `${W} [role=option]`
// 위아래로 굴리는 바퀴(iOS의 피커): 줄은 44pt, 가운데 줄이 값이다. 스크롤 스냅이 줄을 가운데에 세우고, 위아래 끝은 흐려진다.
// 위와 아래에 반 칸 모자란 빈 블록(::before, ::after)을 두어 첫 줄과 끝 줄도 가운데에 올 수 있다(아래 안쪽 여백은 엔진마다 스크롤 길이에 들거나 말거나 한다). 유리는 쓰지 않는다: 숫자를 읽기 쉬워야 한다
const CSS = `${W}{--_h:var(--picker-wheel-height,220px);box-sizing:border-box;position:relative;display:inline-block;vertical-align:middle;width:var(--picker-wheel-width,auto);min-width:4.5em;max-width:100%;height:var(--_h);margin:0;padding:0 6px;overflow:hidden auto;overscroll-behavior:contain;scroll-snap-type:y mandatory;scrollbar-width:none;border:1px solid var(--tobi-edge);border-radius:var(--picker-wheel-radius,18px);background:var(--tobi-well);color:var(--tobi-ink);outline:none;-webkit-mask-image:linear-gradient(transparent,#000 32%,#000 68%,transparent);mask-image:linear-gradient(transparent,#000 32%,#000 68%,transparent)}${W}::before,${W}::after{content:"";display:block;height:calc(var(--_h)/2 - 23px)}${W}::-webkit-scrollbar{display:none}${W}[aria-disabled=true]{opacity:.55}${O}{display:flex;align-items:center;justify-content:center;height:44px;padding:0 10px;border-radius:12px;font-size:19px;font-variant-numeric:tabular-nums;color:var(--tobi-soft);white-space:nowrap;scroll-snap-align:center;cursor:pointer;user-select:none;transition:color var(--tobi-dur-1,.15s),background-color var(--tobi-dur-1,.15s)}${O}[data-selected]{color:var(--tobi-ink);font-weight:650;background:color-mix(in srgb,var(--tobi-ink) 9%,transparent)}${O}[data-disabled]{opacity:.4;cursor:not-allowed}${O}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:-2px}@media (prefers-reduced-motion:reduce){${O}{transition:none;scroll-snap-stop:always}}@media (prefers-reduced-transparency:reduce){${W}{background:Canvas}}@media (forced-colors:active){${W}{border-color:CanvasText;-webkit-mask-image:none;mask-image:none}${O}{color:CanvasText}${O}[data-selected]{background:Highlight;color:HighlightText}${O}:focus-visible{outline-color:Highlight}}`

/** 바퀴의 한 줄: 값 그대로 보이는 글이거나, 값과 보이는 글. */
export type PickerWheelOption = string | { value: string; label?: string; disabled?: boolean }

type Single = Extract<ListboxOptions<string, false>, { multiple?: false }>
type Details = Parameters<NonNullable<Single['onValueChange']>>[1]

export type PickerWheelProps = Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange' | 'onSelect' | 'children'> &
  Pick<Single, 'value' | 'defaultValue' | 'onValueChange' | 'disabled' | 'readOnly' | 'required' | 'name' | 'form' | 'loop'> & {
    /** 줄들, 위에서 아래로. */
    options: readonly PickerWheelOption[]
  }

const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * 굴려서 고르는 바퀴. 가운데 줄이 값이다: 굴리거나 쓸어 넘겨 멈춘 줄이 골라지고, 누른 줄과 키로 고른 줄은 가운데로 미끄러져 온다.
 * 동작(listbox 역할, 탭 자리 하나, 위아래 화살표·Home·End·Page Up/Down·글자로 고르기, 폼 값)은 UI SDK의 Listbox.
 * 움직임 줄이기에서는 미끄러지지 않고 바로 가며, 한 번 쓸어도 한 줄씩만 넘어간다(관성 없음).
 */
export function PickerWheel({ options, value, defaultValue, onValueChange, ref, onScroll, onWheel, onPointerDown, onTouchStart, onTouchEnd, onTouchCancel, ...props }: PickerWheelProps): ReactElement {
  const list = useRef<HTMLDivElement>(null)
  const merged = useMergedRef(ref, list)
  const [controller] = useState(() => createListboxController<string, false>())
  const [picked, setPicked] = useState(value ?? defaultValue ?? null)
  const shown = value !== undefined ? value : picked
  // 타이머로 늦게 도는 settle은 옛 렌더의 값을 쥐고 있을 수 있다: 지금 값은 ref로 읽는다
  const now = useRef(shown)
  const timer = useRef(0)
  const placed = useRef(false)
  // 키나 누름으로 줄을 가운데로 미끄러뜨리는 중이면 그 목표 위치. 사람이 굴린 스크롤과 나눈다
  const aim = useRef<number | null>(null)

  // 손가락이 바퀴 위에 있는 동안: 멈춰 있어도 고르지 않는다
  const held = useRef(false)

  /** 스크롤이 멈춘 뒤 고르기를 다시 잰다 */
  const wait = (): void => {
    clearTimeout(timer.current)
    timer.current = window.setTimeout(settle, 120)
  }

  /** 사람이 굴리기 시작했다: 미끄러뜨리던 것을 놓고 스냅을 되돌리고, 앞선 스크롤의 고르기는 미룬다(그것이 새 스크롤을 되감지 않게) */
  const release = (): void => {
    aim.current = null
    list.current?.style.removeProperty('scroll-snap-type')
    wait()
  }

  /** 값의 줄을 가운데로. 처음과 움직임 줄이기에서는 바로 */
  const center = (smooth: boolean): void => {
    const el = list.current
    const row = [...(el?.querySelectorAll<HTMLElement>('[role=option]') ?? [])].find((o) => o.dataset.value === now.current)
    if (!el || !row) return
    const top = row.offsetTop + row.offsetHeight / 2 - el.clientHeight / 2
    const glide = smooth && !reduced() && Math.abs(el.scrollTop - top) >= 1
    // 미끄러지는 동안은 스냅을 끈다: 고른 줄의 모양이 바뀌면 Firefox는 레이아웃이 바뀌었다고 원래 줄로 다시 스냅해 미끄러짐을 끊는다
    if (glide) {
      aim.current = top
      el.style.setProperty('scroll-snap-type', 'none')
    }
    el.scrollTo({ top, behavior: glide ? 'smooth' : 'auto' })
  }

  useEffect(() => {
    now.current = shown
    center(placed.current)
    placed.current = true
  }, [shown])

  useEffect(() => () => clearTimeout(timer.current), [])

  /** 스크롤이 멈추면 가운데에 가장 가까운 줄(고를 수 있는 것)을 고른다 */
  const settle = (): void => {
    const el = list.current
    if (!el || held.current) return
    if (aim.current !== null) {
      // 우리가 미끄러뜨린 스크롤이 멈췄다: 값은 그대로. 목표에 못 닿았으면 바로 맞추고 스냅을 되돌린다
      const top = aim.current
      release()
      if (Math.abs(el.scrollTop - top) > 2) el.scrollTo({ top, behavior: 'auto' })
      return
    }
    const middle = el.scrollTop + el.clientHeight / 2
    let best: HTMLElement | undefined
    let gap = Infinity
    for (const row of el.querySelectorAll<HTMLElement>('[role=option]:not([aria-disabled=true])')) {
      const d = Math.abs(row.offsetTop + row.offsetHeight / 2 - middle)
      if (d < gap) {
        gap = d
        best = row
      }
    }
    const next = best?.dataset.value
    if (!best || next === undefined) return
    if (next !== now.current && controller.setValue(next)) {
      // 초점이 바퀴 안에 있었다면 새 줄로 옮긴다: 다음 화살표가 여기서 시작한다
      if (el.contains(document.activeElement)) best.focus({ preventScroll: true })
    } else center(true)
  }

  return (
    <>
      <Tokens />
      <Style name="picker-wheel" css={CSS} />
      <Listbox<string, false>
        {...props}
        multiple={false}
        value={value}
        defaultValue={defaultValue}
        onValueChange={(next: string | null, details: Details) => {
          onValueChange?.(next, details)
          if (!details.canceled) setPicked(next)
        }}
        controller={controller}
        // 스크롤은 이 컴포넌트가 한다: 고른 줄을 가장자리가 아니라 가운데로
        keepInView={false}
        data-tobi="picker-wheel"
        ref={merged}
        onScroll={(event) => {
          onScroll?.(event)
          wait()
        }}
        onWheel={(event) => {
          onWheel?.(event)
          release()
        }}
        onPointerDown={(event) => {
          onPointerDown?.(event)
          release()
        }}
        onTouchStart={(event) => {
          onTouchStart?.(event)
          held.current = true
          release()
        }}
        onTouchEnd={(event) => {
          onTouchEnd?.(event)
          held.current = false
          wait()
        }}
        onTouchCancel={(event) => {
          onTouchCancel?.(event)
          held.current = false
          wait()
        }}
      >
        {options.map((option) => {
          const { value: v, label, disabled }: { value: string; label?: string; disabled?: boolean } = typeof option === 'string' ? { value: option } : option
          return (
            <ListboxItem key={v} value={v} label={label ?? v} disabled={disabled} data-value={v}>
              {label ?? v}
            </ListboxItem>
          )
        })}
      </Listbox>
    </>
  )
}
