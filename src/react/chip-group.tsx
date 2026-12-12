import { useEffect, useRef, useState, type ComponentProps, type ReactElement, type ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { PressOptions } from '../dom/press'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Toggle as Item, ToggleGroup as Root } from './sdk/chip-group'
import { mapChildren, Tokens } from './tokens'

const H = '[data-tobi=chip]'
const K = '[data-tobi=chip-check]'
// 거르개 칩: 맑은 유리 알약, 눌린 칩은 강조색에 흰 글자와 체크. 보이는 높이는 36px, 누름 영역은 위아래로 넓혀 44pt
const CSS = `[data-tobi=chip-group]{display:flex;flex-wrap:wrap;gap:8px;padding-block:4px}${H}{appearance:none;position:relative;box-sizing:border-box;display:inline-flex;align-items:center;height:36px;min-width:44px;margin:0;padding:0 16px;border:0;border-radius:999px;font:inherit;font-size:14px;font-weight:600;line-height:1;white-space:nowrap;color:var(--tobi-ink);cursor:pointer;-webkit-tap-highlight-color:transparent;--glass-tint:var(--tobi-tint);--glass-bevel:10;--glass-depth:16;--glass-blur:4;--glass-shadow:inset 0 0 0 1px var(--tobi-line),0 6px 16px -10px rgb(0 0 0/.35);background-color:var(--glass-tint);box-shadow:var(--glass-shadow)}${H}::before{content:"";position:absolute;inset:-4px 0}${H}[data-pressed]{color:var(--tobi-on-accent);--glass-tint:color-mix(in srgb,color-mix(in srgb,var(--tobi-accent) 76%,#000) 96%,transparent);--glass-solid:var(--tobi-accent);--glass-solid-text:var(--tobi-on-accent)}${H}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:3px}${H}[data-disabled]{opacity:.5;cursor:not-allowed}${K}{flex:none;width:0;height:16px;margin-inline-end:0;opacity:0;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;transition:width var(--tobi-dur-1,.15s),margin var(--tobi-dur-1,.15s),opacity var(--tobi-dur-1,.15s)}[data-pressed] ${K}{width:16px;margin-inline-end:6px;opacity:1}@media (prefers-reduced-motion:reduce){${K}{transition:none}}@media (prefers-reduced-transparency:reduce){${H}{background-color:Canvas}${H}[data-pressed]{background-color:var(--tobi-accent)}}@media (forced-colors:active){${H}[role]{border:1px solid ButtonText;color:ButtonText}${H}[role][data-pressed]{background:Highlight!important;color:HighlightText}}`

const CHECK = (
  <svg data-tobi="chip-check" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
)

export type ChipGroupProps<T extends string = string> = Omit<Parameters<typeof Root<T>>[0], 'children'> & {
  /** 폼에 보낼 이름. 주면 눌린 칩의 value마다 숨은 입력칸을 하나씩 둔다. */
  name?: string
  children?: ReactNode
}

/**
 * 거르개 칩 묶음. 동작(`role="group"`, 칩마다 `aria-pressed`, 탭 자리 하나와 읽는 방향을 따르는 화살표,
 * 하나 또는 여럿(`multiple`) 고르기)은 UI SDK의 ToggleGroup. 칩은 줄이 차면 다음 줄로 넘어간다.
 * `aria-label`로 이름을 준다.
 */
export function ChipGroup<T extends string = string>({ name, value, defaultValue, onValueChange, children, ref, ...props }: ChipGroupProps<T>): ReactElement {
  const initial = useRef<T[]>(defaultValue ?? []).current
  const [own, setOwn] = useState<T[]>(initial)
  // 폼 값은 우리가 들고 있어야 숨은 입력칸을 그린다: 제어하지 않을 때도 안에서 제어한다
  const current = value ?? own
  const local = useRef<HTMLDivElement | null>(null)
  const merged = useMergedRef(ref, local)

  useEffect(() => {
    const form = local.current?.closest('form')
    if (!form) return
    // 폼 reset은 처음 값으로 돌린다 (숨은 입력칸은 스스로 돌아가지 않는다)
    const reset = (): void => setOwn(initial)
    form.addEventListener('reset', reset)
    return () => form.removeEventListener('reset', reset)
  }, [initial])

  return (
    <>
      <Tokens />
      <Style name="chip-group" css={CSS} />
      <Root<T>
        {...props}
        value={current}
        onValueChange={(next, details) => {
          onValueChange?.(next, details)
          if (!details.canceled) setOwn(next)
        }}
        data-tobi="chip-group"
        ref={merged}
      >
        {children}
        {name != null && current.map((v) => <input key={v} type="hidden" name={name} value={v} />)}
      </Root>
    </>
  )
}

export type ChipProps = ComponentProps<typeof Item> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
  /** 젤 같은 누름. 기본 켜짐, `false`면 끈다. */
  press?: boolean | Partial<PressOptions>
}

/** 칩 하나. 묶음 안에서는 `value`를 꼭 준다. 눌리면 글 앞에 체크가 자라난다. 글이 이름이다. */
export function Chip({ glass, press = true, children, ref, ...props }: ChipProps): ReactElement {
  const local = useGlass<HTMLButtonElement>(glass, press)
  const merged = useMergedRef(ref, local)
  return (
    <Item {...props} data-tobi="chip" ref={merged}>
      {mapChildren(children, (node) => (
        <>
          {CHECK}
          {node}
        </>
      ))}
    </Item>
  )
}
