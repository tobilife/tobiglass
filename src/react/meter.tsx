import { Children, isValidElement, type ComponentProps, type ReactElement } from 'react'

import { Style } from './parts'
import { Meter as Root, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from './sdk/meter'
import { Tokens } from './tokens'

const M = '[data-tobi=meter]'
// Progress와 같은 짜임: 이름과 값이 한 줄, 아래에 가는 홈. 막대 색은 문턱이 정한 색조(--_c)를 따르고, 문턱이 없으면 강조색
const CSS = `${M}{--_c:var(--tobi-accent);display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:baseline;gap:8px 12px;min-width:0;color:var(--tobi-ink);font-size:14px}${M}[data-tone=success]{--_c:var(--tobi-success)}${M}[data-tone=warning]{--_c:var(--tobi-warning)}${M}[data-tone=danger]{--_c:var(--tobi-danger)}${M} [data-slot=meter-label]{font-weight:600}${M} [data-slot=meter-value]{color:var(--tobi-soft);font-variant-numeric:tabular-nums}${M} [data-slot=meter-track]{grid-column:1/-1;height:var(--meter-height,8px);border-radius:999px;overflow:hidden;background:var(--tobi-well);box-shadow:inset 0 0 0 1px var(--tobi-edge)}${M} [data-slot=meter-indicator]{height:100%;border-radius:inherit;background:var(--_c);transition:width .3s cubic-bezier(.2,.7,.2,1),background-color .3s}@media (prefers-reduced-motion:reduce){${M} [data-slot=meter-indicator]{transition:none}}@media (prefers-reduced-transparency:reduce){${M} [data-slot=meter-track]{background:color-mix(in srgb,var(--tobi-ink) 12%,Canvas)}}@media (forced-colors:active){${M} [data-slot=meter-track]{border:1px solid CanvasText}${M} [data-slot=meter-indicator]{background:Highlight}}`

export type MeterProps = ComponentProps<typeof Root> & {
  /** 이보다 낮으면 낮은 칸. 기본 `min`. */
  low?: number
  /** 이보다 높으면 높은 칸. 기본 `max`. */
  high?: number
  /** 가장 좋은 값. 이 값이 든 칸이 좋은 칸이다. 기본 범위의 가운데. */
  optimum?: number
}

const num = (x: number | undefined, fallback: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : fallback)
const clamp = (x: number, lo: number, hi: number): number => Math.min(Math.max(x, lo), hi)

/**
 * HTML `<meter>`의 규칙: low와 high가 범위를 세 칸으로 나누고, optimum이 든 칸이 좋은 칸이다.
 * 값이 좋은 칸이면 success, 한 칸 떨어지면 warning, 두 칸 떨어지면 danger. 문턱을 하나도 주지 않으면 색조가 없다(강조색).
 */
function toneOf(value: number | undefined, min?: number, max?: number, low?: number, high?: number, optimum?: number): 'success' | 'warning' | 'danger' | undefined {
  if (low == null && high == null && optimum == null) return undefined
  // UI SDK와 같은 기본값: min 0, max 100, max가 min보다 작으면 min
  const a = num(min, 0)
  const b = Math.max(a, num(max, 100))
  const lo = clamp(num(low, a), a, b)
  const hi = clamp(num(high, b), lo, b)
  const zone = (x: number): number => (x < lo ? 0 : x > hi ? 2 : 1)
  const far = Math.abs(zone(clamp(num(value, a), a, b)) - zone(clamp(num(optimum, (a + b) / 2), a, b)))
  return (['success', 'warning', 'danger'] as const)[far]
}

/**
 * 오르내리는 수준(배터리, 저장 공간, 신호). 역할 meter와 값 읽기는 UI SDK Meter.
 * 라벨과 값을 children으로 넣으면 막대는 그 뒤에 붙는다. children이 없으면 막대만: 이름은 `aria-label`로.
 */
export function Meter({ low, high, optimum, children, ...props }: MeterProps): ReactElement {
  const tone = toneOf(props.value, props.min, props.max, low, high, optimum)
  return (
    <>
      <Tokens />
      <Style name="meter" css={CSS} />
      <Root {...props} data-tobi="meter" data-tone={tone}>
        {typeof children === 'function' ? (
          children
        ) : (
          <>
            {children}
            {/* 막대를 직접 넣지 않았으면 라벨과 값 뒤에 기본 막대를 붙인다 */}
            {!Children.toArray(children).some((child) => isValidElement(child) && child.type === MeterTrack) && (
              <MeterTrack>
                <MeterIndicator />
              </MeterTrack>
            )}
          </>
        )}
      </Root>
    </>
  )
}

export { MeterIndicator, MeterLabel, MeterTrack, MeterValue }
