import { animate, prefersReducedMotion, Spring, SPRING_SNAPPY, type SpringConfig } from '../../core/spring'
import { attachGlass, type GlassHandle, type GlassOptions } from '../glass'

/** 스위치·슬라이더 손잡이의 유리: 쉬는 동안은 흰 알약, 부풀면 맑은 렌즈. */
export const THUMB_GLASS: Partial<GlassOptions> = { bevel: 9, depth: 18, blur: 0, saturate: 1.25, specular: 0.7, fallbackBlur: 1.5 }

export interface ThumbSkinOptions {
  /** 위치(0~1)를 칠할 CSS 변수. 부푼 정도는 늘 `--_a`. */
  property: string
  spring?: SpringConfig
  /** 목표와 이만큼 떨어져 있으면 잡지 않아도 부푼다. 기본: 잡았을 때만. */
  swellGap?: number
  /** 칠할 때 0~1로 가둔다 (스위치의 고무줄은 가두지 않는다). */
  clamp?: boolean
  glass?: Partial<GlassOptions> | false
  /** false면 스프링 없이 바로 옮긴다. */
  motion?: boolean
}

export interface ThumbSkin {
  /** 지금 그려진 위치. */
  readonly value: number
  readonly target: number
  /** 위치를 옮긴다. `instant`이거나 움직임 줄이기면 스프링 없이. */
  to(position: number, instant?: boolean): void
  /** 잡고 있는 동안 true. */
  hold(on: boolean): void
  destroy(): void
}

/**
 * 손잡이 하나의 몸짓: 위치 스프링, 부풀기 스프링, 손잡이 유리.
 * `host`에 CSS 변수를 칠하고 `thumb`에 유리를 붙인다. 커스텀 요소와 React 컴포넌트가 같이 쓴다.
 */
export function thumbSkin(host: HTMLElement, thumb: HTMLElement | null, options: ThumbSkinOptions): ThumbSkin {
  const { property, swellGap = Infinity, clamp = false, motion = true } = options
  const pos = new Spring(0, options.spring ?? SPRING_SNAPPY)
  const active = new Spring(0, SPRING_SNAPPY)
  let held = false
  let alive = true
  const glass: GlassHandle | null = thumb && options.glass !== false ? attachGlass(thumb, { ...THUMB_GLASS, ...options.glass }) : null

  const paint = (): void => {
    const p = clamp ? Math.min(1, Math.max(0, pos.value)) : pos.value
    host.style.setProperty(property, p.toFixed(4))
    host.style.setProperty('--_a', Math.max(0, active.value).toFixed(4))
  }

  const tick = (dt: number): boolean => {
    if (!alive) return false
    const moving = pos.step(dt)
    // 잡고 있거나 아직 멀리 가는 중이면 유리로 부푼다
    active.target = held || Math.abs(pos.target - pos.value) > swellGap ? 1 : 0
    const swelling = active.step(dt)
    paint()
    return moving || swelling || active.target !== active.value
  }

  const still = (): boolean => !motion || prefersReducedMotion()

  return {
    get value() {
      return pos.value
    },
    get target() {
      return pos.target
    },
    to(position, instant = false) {
      pos.target = position
      if (instant || still()) {
        pos.snap()
        active.snap(held && !still() ? 1 : 0)
        paint()
      } else animate(tick)
    },
    hold(on) {
      held = on
      if (still()) return
      animate(tick)
    },
    destroy() {
      alive = false
      glass?.destroy()
    },
  }
}
