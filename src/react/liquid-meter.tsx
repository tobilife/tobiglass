import { useEffect, useRef, useState, type ComponentProps, type CSSProperties, type ReactElement, type ReactNode } from 'react'

import { animate, prefersReducedMotion, Spring, SPRING_WOBBLY } from '../core/spring'
import { Style } from './parts'
import { Meter as Root, MeterLabel, MeterValue } from './sdk/liquid-meter'
import { Tokens } from './tokens'

const M = '[data-tobi=liquid-meter]'
const V = '[data-slot=liquid-vessel]'
// 유리 그릇에 물이 값만큼 차 있다. 값이 바뀌면 수면이 출렁이다 가라앉는다 (끝없이 움직이지 않는다).
// 물빛은 문턱이 정한 색조(--_c), 문턱이 없으면 강조색
const CSS = `${M}{--_c:var(--tobi-accent);display:grid;grid-template-columns:auto minmax(0,1fr);align-items:end;gap:2px 12px;min-width:0;color:var(--tobi-ink);font-size:14px}${M}[data-tone=success]{--_c:var(--tobi-success)}${M}[data-tone=warning]{--_c:var(--tobi-warning)}${M}[data-tone=danger]{--_c:var(--tobi-danger)}${V}{grid-row:span 2;position:relative;width:var(--liquid-size,56px);height:calc(var(--liquid-size,56px)*1.3);overflow:hidden;border-radius:14px;background:var(--tobi-well);box-shadow:inset 0 0 0 1px var(--tobi-edge),inset 0 8px 14px -10px #fff8}${M}[data-shape=round] ${V}{height:var(--liquid-size,56px);border-radius:50%}${V} svg{position:absolute;inset:0;width:100%;height:100%}${V} path{fill:var(--_c);opacity:.88}${V}::after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(100deg,#fff5,#fff0 40%)}${M} [data-slot=meter-label]{align-self:end;font-weight:600}${M} [data-slot=meter-value]{align-self:start;color:var(--tobi-soft);font-size:20px;font-weight:600;font-variant-numeric:tabular-nums}@media (prefers-reduced-motion:reduce){${V} path{transition:none}}@media (prefers-reduced-transparency:reduce){${V}::after{display:none}}@media (forced-colors:active){${V}{border:1px solid CanvasText}${V} path{forced-color-adjust:none;fill:Highlight}}`

export type LiquidMeterProps = Omit<ComponentProps<typeof Root>, 'children'> & {
  /** 무엇의 수준인가 (예: "Tank"). meter 의 이름이다. */
  label: ReactNode
  /** 이보다 낮으면 낮은 칸. 기본 `min`. */
  low?: number
  /** 이보다 높으면 높은 칸. 기본 `max`. */
  high?: number
  /** 가장 좋은 값. 기본 범위의 가운데. */
  optimum?: number
  /** 그릇 모양: 둥근 네모 통(기본)이나 둥근 창. */
  shape?: 'tank' | 'round'
}

const num = (x: number | undefined, fallback: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : fallback)
const clamp = (x: number, lo: number, hi: number): number => Math.min(Math.max(x, lo), hi)

/** Meter 와 같은 `<meter>` 규칙: optimum 이 든 칸에서 몇 칸 떨어졌나로 색조를 정한다 */
function toneOf(value: number, a: number, b: number, low?: number, high?: number, optimum?: number): 'success' | 'warning' | 'danger' | undefined {
  if (low == null && high == null && optimum == null) return undefined
  const lo = clamp(num(low, a), a, b)
  const hi = clamp(num(high, b), lo, b)
  const zone = (x: number): number => (x < lo ? 0 : x > hi ? 2 : 1)
  return (['success', 'warning', 'danger'] as const)[Math.abs(zone(clamp(value, a, b)) - zone(clamp(num(optimum, (a + b) / 2), a, b)))]
}

/** 수면 하나: 높이 `y`(0 위, 100 아래), 기울기 `a`. 양 끝이 반대로 오르내려 출렁인다 */
const surface = (y: number, a: number): string => `M0 ${(y + a).toFixed(2)}C35 ${(y - a).toFixed(2)} 65 ${(y + a).toFixed(2)} 100 ${(y - a).toFixed(2)}V100H0Z`

/**
 * 그릇에 물이 찬 모양의 수준 표시 (물탱크, 배터리, 저장 공간). 역할 meter 와 값 읽기는 UI SDK Meter.
 * 값이 바뀌면 물이 스프링으로 따라가며 출렁이다 멈춘다. 줄인 움직임에서는 바로 옮긴다.
 */
export function LiquidMeter({ label, low, high, optimum, shape = 'tank', ...props }: LiquidMeterProps): ReactElement {
  const min = num(props.min, 0)
  const max = Math.max(min, num(props.max, 100))
  const value = clamp(num(props.value ?? undefined, min), min, max)
  const level = max > min ? (value - min) / (max - min) : 0
  const path = useRef<SVGPathElement>(null)
  const spring = useRef<Spring | null>(null)
  // 프레임마다 부르는 함수는 하나: 값이 잇달아 바뀌어도 같은 스프링을 두 번 밀지 않는다
  const tick = useRef((dt: number): boolean => {
    const s = spring.current
    if (!s) return false
    const moving = s.step(dt)
    // 수면의 기울기는 물이 움직이는 빠르기를 따른다: 멈추면 평평해진다
    path.current?.setAttribute('d', surface(s.value, moving ? clamp(s.velocity * 0.06, -9, 9) : 0))
    return moving
  }).current

  // d 는 처음 한 번만 React 가 쓴다: 그 뒤로는 스프링이 쓴다 (새 값으로 한 프레임 튀지 않게)
  const [initial] = useState(() => surface(100 * (1 - level), 0))

  useEffect(() => {
    const target = 100 * (1 - level)
    if (!spring.current) {
      // 처음 그릴 때는 출렁이지 않는다
      spring.current = new Spring(target, SPRING_WOBBLY)
      return
    }
    const s = spring.current
    s.target = target
    if (prefersReducedMotion()) {
      s.snap()
      path.current?.setAttribute('d', surface(target, 0))
      return
    }
    animate(tick)
  }, [level, tick])

  return (
    <>
      <Tokens />
      <Style name="liquid-meter" css={CSS} />
      <Root {...props} data-tobi="liquid-meter" data-tone={toneOf(value, min, max, low, high, optimum)} data-shape={shape}>
        <span data-slot="liquid-vessel" aria-hidden="true" style={{ '--liquid-level': Number(level.toFixed(4)) } as CSSProperties}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            <path ref={path} d={initial} />
          </svg>
        </span>
        <MeterLabel>{label}</MeterLabel>
        <MeterValue />
      </Root>
    </>
  )
}
