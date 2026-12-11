import { animate, prefersReducedMotion, Spring, SPRING_SNAPPY, SPRING_WOBBLY } from '../../core/spring'
import { attachGlass, type GlassHandle, type GlassOptions } from '../glass'

export const LENS_GLASS: Partial<GlassOptions> = { bevel: 12, depth: 22, blur: 0, saturate: 1.3, specular: 0.7, fallbackBlur: 0 }

/**
 * 세그먼트 컨트롤의 CSS (`css.ts`의 문법). 선택지는 `::slotted(…)`, 선택 위를 건너가는 유리는 `.lens`.
 * 렌즈 자리는 `--_x`·`--_w`(px), 부푼 정도는 `--_a`.
 */
export const SEGMENTED_CSS = `&{display:inline-flex;position:relative;box-sizing:border-box;padding:4px;border-radius:999px;background:var(--segmented-bg,rgb(120 120 128/.2));isolation:isolate;user-select:none;-webkit-user-select:none;vertical-align:middle;--_x:0px;--_w:0px;--_a:0}
&([hidden]){display:none}
::slotted(*){appearance:none;border:0;margin:0;background:none;font:inherit;color:inherit;position:relative;z-index:1;padding:8px 18px;border-radius:999px;cursor:pointer;white-space:nowrap;-webkit-tap-highlight-color:transparent}
::slotted([disabled]){opacity:.4;cursor:not-allowed}
::slotted(:focus-visible){outline:2px solid var(--segmented-ring,Highlight);outline-offset:1px}
& .lens{position:absolute;z-index:0;box-sizing:border-box;top:4px;bottom:4px;left:0;width:var(--_w);translate:var(--_x) 0;scale:calc(1 + var(--_a)*.1);border-radius:999px;pointer-events:none;--glass-tint:rgb(255 255 255/calc(.3 - var(--_a)*.22));--glass-shadow:0 1px 3px rgb(0 0 0/.16),0 4px 12px rgb(0 0 0/.12)}
& .lens[hidden]{display:none}
@media (forced-colors:active){& .lens{background:none!important;border:2px solid Highlight}}`

export interface LensSkin {
  /** 렌즈를 선택지 자리로 옮긴다 (호스트 기준 px). 처음 놓을 때는 미끄러지지 않는다. */
  place(x: number, width: number, instant?: boolean): void
  /** 놓을 자리가 없으면 숨긴다. */
  hide(): void
  destroy(): void
}

/**
 * 선택지 위를 건너가는 유리 렌즈: 위치는 출렁이며(WOBBLY) 따라가고, 너비는 바로(SNAPPY) 맞추고,
 * 멀리 가는 동안만 조금 부푼다.
 */
export function lensSkin(host: HTMLElement, lens: HTMLElement, options: { glass?: Partial<GlassOptions> | false; motion?: boolean } = {}): LensSkin {
  const x = new Spring(0, SPRING_WOBBLY)
  const w = new Spring(0, SPRING_SNAPPY)
  const active = new Spring(0, SPRING_SNAPPY)
  let placed = false
  let alive = true
  const glass: GlassHandle | null = options.glass === false ? null : attachGlass(lens, { ...LENS_GLASS, ...options.glass })

  const paint = (): void => {
    host.style.setProperty('--_x', `${x.value.toFixed(2)}px`)
    // 정수 px: 같은 너비의 유리 맵을 다시 쓴다
    host.style.setProperty('--_w', `${Math.max(0, Math.round(w.value))}px`)
    host.style.setProperty('--_a', Math.max(0, active.value).toFixed(4))
  }

  const tick = (dt: number): boolean => {
    if (!alive) return false
    const a = x.step(dt)
    const b = w.step(dt)
    active.target = Math.abs(x.target - x.value) > 3 ? 1 : 0
    const c = active.step(dt)
    paint()
    return a || b || c || active.target !== active.value
  }

  return {
    place(left, width, instant = false) {
      lens.hidden = false
      x.target = left
      w.target = width
      if (instant || !placed || options.motion === false || prefersReducedMotion()) {
        placed = true
        x.snap()
        w.snap()
        active.snap(0)
        paint()
      } else animate(tick)
    },
    hide() {
      lens.hidden = true
      placed = false
    },
    destroy() {
      alive = false
      glass?.destroy()
    },
  }
}
