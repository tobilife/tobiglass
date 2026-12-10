export interface SpringConfig {
  stiffness: number
  damping: number
  mass: number
}

export const SPRING_SNAPPY: SpringConfig = { stiffness: 420, damping: 30, mass: 1 }
export const SPRING_WOBBLY: SpringConfig = { stiffness: 300, damping: 14, mass: 1 }

const SUBSTEP = 1 / 240
const MAX_DT = 1 / 20
const REST = 1e-3

/** 감쇠 스프링 한 개. 고정 보조 스텝으로 적분하므로 프레임 속도와 무관하게 같은 곡선이 나온다. */
export class Spring {
  value: number
  velocity = 0
  target: number
  config: SpringConfig

  constructor(value = 0, config: SpringConfig = SPRING_SNAPPY) {
    this.value = value
    this.target = value
    this.config = config
  }

  /** 목표로 즉시 옮긴다. */
  snap(value: number = this.target): void {
    this.value = value
    this.target = value
    this.velocity = 0
  }

  get resting(): boolean {
    return Math.abs(this.target - this.value) < REST && Math.abs(this.velocity) < REST
  }

  /** dt초만큼 진행. 아직 움직이는 중이면 true. */
  step(dt: number): boolean {
    let left = Math.min(Math.max(dt, 0), MAX_DT)
    const { stiffness, damping, mass } = this.config
    while (left > 1e-9) {
      const h = Math.min(SUBSTEP, left)
      const accel = (stiffness * (this.target - this.value) - damping * this.velocity) / mass
      this.velocity += accel * h
      this.value += this.velocity * h
      left -= h
    }
    if (this.resting) {
      this.snap()
      return false
    }
    return true
  }
}

type Tick = (dt: number) => boolean

const ticks = new Set<Tick>()
let frame = 0
let last = 0

function loop(now: number): void {
  const dt = last ? (now - last) / 1000 : 1 / 60
  last = now
  for (const tick of [...ticks]) {
    let alive = false
    try {
      alive = tick(dt)
    } catch (error) {
      ticks.delete(tick)
      queueMicrotask(() => {
        throw error
      })
      continue
    }
    if (!alive) ticks.delete(tick)
  }
  if (ticks.size) frame = requestAnimationFrame(loop)
  else {
    frame = 0
    last = 0
  }
}

/**
 * 공용 프레임 루프에 등록한다. `tick`이 false를 돌려주면 빠지고, 남은 것이 없으면 루프가 멈춘다.
 * 이미 등록된 함수는 다시 등록되지 않는다.
 */
export function animate(tick: Tick): void {
  ticks.add(tick)
  if (!frame && typeof requestAnimationFrame === 'function') frame = requestAnimationFrame(loop)
}

export function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}
