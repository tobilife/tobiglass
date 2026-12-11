import type { ComponentProps, CSSProperties, ReactElement, ReactNode } from 'react'

import { Style } from './parts'
import { Meter as Root, MeterLabel, MeterValue, type MeterValueState } from './sdk/gauge'
import { Tokens } from './tokens'

const G = '[data-tobi=gauge]'
const D = '[data-tobi=gauge-dial]'
// 다이얼(정사각 svg)과 가운데 값이 한 칸에 겹치고(칸 크기를 못 박아 둔다: 높이 auto인 svg는 WebKit과 Firefox에서 칸을 키워 값이 아래로 밀린다), 이름은 그 아래 호의 두 끝 사이로 조금 올라온다.
// 호는 처음 그릴 때 0에서 값까지 차오르고, 값이 바뀌면 따라 움직인다. 동작 줄이기에서는 둘 다 없다
const CSS = `${G}{--_c:var(--tobi-accent);display:inline-grid;justify-items:center;color:var(--tobi-ink);font-size:14px}${G}[data-tone=success]{--_c:var(--tobi-success)}${G}[data-tone=warning]{--_c:var(--tobi-warning)}${G}[data-tone=danger]{--_c:var(--tobi-danger)}${D}{display:grid;grid-template:var(--gauge-size,120px)/var(--gauge-size,120px)}${D}>*{grid-area:1/1}${D} svg{display:block;width:100%;height:100%}${G} [data-slot=meter-value]{place-self:center;font-size:calc(var(--gauge-size,120px)*.22);font-weight:650;letter-spacing:-.02em;line-height:1;font-variant-numeric:tabular-nums}${G} [data-slot=meter-label]{margin-top:calc(var(--gauge-size,120px)*-.1);color:var(--tobi-soft);font-size:13px;font-weight:600;text-align:center}[data-tobi=gauge-track]{stroke:var(--tobi-edge)}[data-tobi=gauge-arc]{stroke:var(--_c);transition:stroke-dasharray .6s cubic-bezier(.2,.7,.2,1),stroke .3s;animation:tobi-gauge .9s cubic-bezier(.2,.7,.2,1)}@keyframes tobi-gauge{from{stroke-dasharray:0 100}}@media (prefers-reduced-motion:reduce){[data-tobi=gauge-arc]{transition:none;animation:none}}@media (prefers-reduced-transparency:reduce){[data-tobi=gauge-track]{stroke:color-mix(in srgb,var(--tobi-ink) 22%,Canvas)}}@media (forced-colors:active){[data-tobi=gauge-track]{stroke:GrayText}[data-tobi=gauge-arc]{stroke:Highlight}}`

// 270도 호: 왼쪽 아래(135°)에서 시계 방향으로 꼭대기를 지나 오른쪽 아래(45°)까지. pathLength가 100이라 대시 길이가 곧 퍼센트다.
// 오른쪽에서 왼쪽으로 읽는 페이지에서도 뒤집지 않는다: 계기판과 시계는 어느 언어에서나 시계 방향으로 돈다
const ARC = 'M20.3 79.7A42 42 0 1 1 79.7 79.7'

export type GaugeProps = Omit<ComponentProps<typeof Root>, 'children'> & {
  /** 이보다 낮으면 낮은 칸. 기본 `min`. */
  low?: number
  /** 이보다 높으면 높은 칸. 기본 `max`. */
  high?: number
  /** 가장 좋은 값. 이 값이 든 칸이 좋은 칸이다. 기본 범위의 가운데. */
  optimum?: number
  /** 다이얼 아래 보이는 이름. 없으면 `aria-label`로 이름을 준다. */
  label?: ReactNode
  /** 다이얼 지름(픽셀). 기본 120. */
  size?: number
  /** 가운데 글자. 기본은 형식에 맞춘 값("72%"). 상태 함수도 된다. 읽는 값은 `format`과 `getValueLabel`이 정한다. */
  children?: ReactNode | ((state: MeterValueState) => ReactNode)
}

const num = (x: number | undefined, fallback: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : fallback)
const clamp = (x: number, lo: number, hi: number): number => Math.min(Math.max(x, lo), hi)

/** Meter와 같은 HTML `<meter>` 규칙: 좋은 칸이면 success, 한 칸 떨어지면 warning, 두 칸이면 danger. */
function toneOf(value: number | undefined, min?: number, max?: number, low?: number, high?: number, optimum?: number): 'success' | 'warning' | 'danger' | undefined {
  if (low == null && high == null && optimum == null) return undefined
  const a = num(min, 0)
  const b = Math.max(a, num(max, 100))
  const lo = clamp(num(low, a), a, b)
  const hi = clamp(num(high, b), lo, b)
  const zone = (x: number): number => (x < lo ? 0 : x > hi ? 2 : 1)
  const far = Math.abs(zone(clamp(num(value, a), a, b)) - zone(clamp(num(optimum, (a + b) / 2), a, b)))
  return (['success', 'warning', 'danger'] as const)[far]
}

/** 크기 변수를 받은 style 앞에 둔다. style이 상태 함수여도 함수로 남긴다. */
function sized(size: number | undefined, style: GaugeProps['style']): GaugeProps['style'] {
  if (size == null) return style
  const own = { '--gauge-size': `${size}px` } as CSSProperties
  if (typeof style === 'function') {
    const fn = style
    return (state) => ({ ...own, ...fn(state) })
  }
  return { ...own, ...style }
}

/**
 * 둥근 계기판: 270도 호가 값만큼 차고, 가운데에 값을 쓴다. 역할 meter와 값 읽기는 UI SDK Meter.
 * 문턱(low, high, optimum)은 Meter와 같이 호의 색을 정한다.
 */
export function Gauge({ low, high, optimum, label, size, style, children, ...props }: GaugeProps): ReactElement {
  const tone = toneOf(props.value, props.min, props.max, low, high, optimum)
  return (
    <>
      <Tokens />
      <Style name="gauge" css={CSS} />
      <Root {...props} style={sized(size, style)} data-tobi="gauge" data-tone={tone}>
        {(state) => {
          const dash = Math.round(state.percent * 100) / 100
          return (
            <>
              <span data-tobi="gauge-dial">
                <svg viewBox="0 0 100 100" fill="none" strokeWidth="9" strokeLinecap="round" aria-hidden="true">
                  <path data-tobi="gauge-track" d={ARC} />
                  {/* 0이면 둥근 끝이 점으로 남지 않게 숨긴다 */}
                  <path data-tobi="gauge-arc" d={ARC} pathLength={100} style={{ strokeDasharray: `${dash} 100`, opacity: dash > 0 ? undefined : 0 }} />
                </svg>
                <MeterValue>{children}</MeterValue>
              </span>
              {label != null && <MeterLabel>{label}</MeterLabel>}
            </>
          )
        }}
      </Root>
    </>
  )
}
