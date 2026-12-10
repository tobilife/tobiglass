import { animate, prefersReducedMotion, Spring, SPRING_WOBBLY, type SpringConfig } from '../core/spring'

export interface PressOptions {
  /** 포인터가 올라왔을 때 배율. */
  hover: number
  /** 눌렀을 때 배율. 유리는 눌리면 부푼다. */
  press: number
  /** 누른 채 끌 때 포인터를 따라오는 비율 (0 = 제자리). */
  pull: number
  /** 따라오는 최대 거리 (px). */
  maxPull: number
  spring: SpringConfig
}

export const DEFAULT_PRESS: PressOptions = { hover: 1.03, press: 1.08, pull: 0.14, maxPull: 14, spring: SPRING_WOBBLY }

export interface PressHandle {
  destroy(): void
}

const handles = new WeakMap<HTMLElement, PressHandle>()

/**
 * 젤 같은 누름: 올리면 살짝 부풀고, 누르면 더 부풀고, 누른 채 끌면 그쪽으로 늘어났다가 놓으면 출렁이며 돌아온다.
 * CSS `scale`·`translate` 개별 속성에 쓰므로 요소의 `transform`은 건드리지 않는다.
 * `prefers-reduced-motion`이면 움직이지 않는다.
 */
export function attachPress(element: HTMLElement, options: Partial<PressOptions> = {}): PressHandle {
  if (typeof document === 'undefined') return { destroy() {} }
  const existing = handles.get(element)
  if (existing) return existing
  const o = { ...DEFAULT_PRESS, ...options }
  const scale = new Spring(1, o.spring)
  const dx = new Spring(0, o.spring)
  const dy = new Spring(0, o.spring)
  let hovered = false
  let pressed = false
  let pointer = -1
  let startX = 0
  let startY = 0

  const tick = (dt: number): boolean => {
    const a = scale.step(dt)
    const b = dx.step(dt)
    const c = dy.step(dt)
    const pull = Math.hypot(dx.value, dy.value)
    const s = element.style
    if (!a && !b && !c && scale.value === 1 && pull === 0) {
      s.removeProperty('scale')
      s.removeProperty('translate')
      return false
    }
    // 끌리는 방향으로 늘어나고 직각 방향으로는 조금 준다
    const stretch = Math.min(pull / 120, 0.12)
    const along = Math.abs(dx.value) >= Math.abs(dy.value)
    const sx = scale.value * (1 + (along ? stretch : -stretch * 0.5))
    const sy = scale.value * (1 + (along ? -stretch * 0.5 : stretch))
    s.setProperty('scale', `${sx.toFixed(4)} ${sy.toFixed(4)}`)
    s.setProperty('translate', `${dx.value.toFixed(2)}px ${dy.value.toFixed(2)}px`)
    return a || b || c
  }

  const aim = () => {
    if (prefersReducedMotion() || isDisabled(element)) {
      scale.snap(1)
      dx.snap(0)
      dy.snap(0)
    } else {
      scale.target = pressed ? o.press : hovered ? o.hover : 1
      if (!pressed) dx.target = dy.target = 0
    }
    animate(tick)
  }

  const enter = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    hovered = true
    aim()
  }
  const leave = () => {
    hovered = false
    aim()
  }
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return
    pressed = true
    pointer = e.pointerId
    startX = e.clientX
    startY = e.clientY
    // 요소 밖에서 놓아도 풀리도록 창에서 듣는다. 누르는 동안에만: 쉬는 버튼은 리스너를 남기지 않는다
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    aim()
  }
  const unlisten = () => {
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', up)
  }
  const move = (e: PointerEvent) => {
    if (!pressed || e.pointerId !== pointer || prefersReducedMotion()) return
    const limit = (v: number) => Math.max(-o.maxPull, Math.min(o.maxPull, v * o.pull))
    dx.target = limit(e.clientX - startX)
    dy.target = limit(e.clientY - startY)
    animate(tick)
  }
  const up = (e: PointerEvent) => {
    if (e.pointerId !== pointer) return
    pressed = false
    pointer = -1
    unlisten()
    aim()
  }
  const key = (e: KeyboardEvent) => {
    if (e.key !== ' ' && e.key !== 'Enter') return
    const next = e.type === 'keydown'
    if (next === pressed) return
    pressed = next
    aim()
  }
  const blur = () => {
    if (!pressed) return
    pressed = false
    aim()
  }

  element.addEventListener('pointerenter', enter)
  element.addEventListener('pointerleave', leave)
  element.addEventListener('pointerdown', down)
  element.addEventListener('keydown', key)
  element.addEventListener('keyup', key)
  element.addEventListener('blur', blur)

  const handle: PressHandle = {
    destroy() {
      element.removeEventListener('pointerenter', enter)
      element.removeEventListener('pointerleave', leave)
      element.removeEventListener('pointerdown', down)
      element.removeEventListener('keydown', key)
      element.removeEventListener('keyup', key)
      element.removeEventListener('blur', blur)
      unlisten()
      element.style.removeProperty('scale')
      element.style.removeProperty('translate')
      handles.delete(element)
    },
  }
  handles.set(element, handle)
  return handle
}

const isDisabled = (element: HTMLElement) =>
  (element as HTMLButtonElement).disabled === true || element.getAttribute('aria-disabled') === 'true'
