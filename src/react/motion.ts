import { useCallback, useEffect, useRef, useState, type RefCallback } from 'react'

import { animate, prefersReducedMotion } from '../core/spring'
import { watchMotion } from '../dom/motion'
import { attachPress, type PressHandle, type PressOptions } from '../dom/press'

export type RevealKind = 'up' | 'down' | 'left' | 'right' | 'scale' | 'fade'

export interface RevealOptions {
  /** 나타나기 전 기다리는 시간 (ms). */
  delay?: number
}

/** 요소에 펼쳐 넣는 속성. 서버 렌더에도 들어가므로 스크립트가 붙기 전과 후의 마크업이 같다. */
export interface RevealProps {
  ref: RefCallback<HTMLElement>
  'data-reveal': RevealKind
  'data-reveal-delay'?: number
}

export interface TiltProps {
  ref: RefCallback<HTMLElement>
  'data-tilt': number
}

export interface CountUpOptions {
  /** 세는 시간 (ms). 기본 1400. */
  duration?: number
}

export interface CountUp {
  ref: RefCallback<Element>
  /** 지금 보여 줄 값. 화면에 들어오기 전과 움직임을 줄이는 설정에서는 목표값 그대로다. */
  value: number
}

/** 붙은 요소 하나에 움직임 속성을 켜고, 떨어지면 끈다. */
function useWatched(): RefCallback<HTMLElement> {
  const stop = useRef<(() => void) | null>(null)
  return useCallback((node: HTMLElement | null) => {
    stop.current?.()
    stop.current = node ? watchMotion(node) : null
  }, [])
}

/**
 * 화면에 들어올 때 한 번 나타난다. `<section {...useReveal('up', { delay: 120 })}>`.
 * `prefers-reduced-motion`이면 숨기지도 움직이지도 않는다.
 */
export function useReveal(kind: RevealKind = 'up', options: RevealOptions = {}): RevealProps {
  const ref = useWatched()
  return options.delay ? { ref, 'data-reveal': kind, 'data-reveal-delay': options.delay } : { ref, 'data-reveal': kind }
}

/** 포인터를 따라 최대 `max`도 기운다. `--pointer-x`·`--pointer-y`로 빛을 그릴 수 있다. `<div {...useTilt(8)}>`. */
export function useTilt(max = 6): TiltProps {
  return { ref: useWatched(), 'data-tilt': max }
}

/** 젤 같은 누름만 (유리 없이). 돌려받은 ref를 요소에 건다. */
export function usePress<T extends HTMLElement = HTMLElement>(options: Partial<PressOptions> = {}): RefCallback<T> {
  const key = JSON.stringify(options)
  const state = useRef<{ node: T | null; handle: PressHandle | null; key: string }>({ node: null, handle: null, key }).current
  state.key = key
  const ref = useCallback(
    (node: T | null) => {
      if (node === state.node) return
      state.handle?.destroy()
      state.handle = null
      state.node = node
      if (node) state.handle = attachPress(node, JSON.parse(state.key) as Partial<PressOptions>)
    },
    [state],
  )
  useEffect(() => {
    if (!state.node) return
    state.handle?.destroy()
    state.handle = attachPress(state.node, JSON.parse(key) as Partial<PressOptions>)
  }, [state, key])
  return ref
}

/**
 * 화면에 처음 들어오면 0에서 `target`까지 센다. 값의 모양(자릿수, 쉼표)은 쓰는 쪽이 정한다:
 * `const { ref, value } = useCountUp(1280); <b ref={ref}>{Math.round(value).toLocaleString()}</b>`.
 * 한 번 센 뒤에 `target`이 바뀌면 바로 그 값으로 바뀐다.
 */
export function useCountUp(target: number, options: CountUpOptions = {}): CountUp {
  const duration = Math.max(1, options.duration ?? 1400) / 1000
  const [value, setValue] = useState(target)
  const [node, setNode] = useState<Element | null>(null)
  const counted = useRef(false)
  const ref = useCallback((element: Element | null) => setNode(element), [])

  useEffect(() => {
    if (!node || counted.current || prefersReducedMotion() || typeof IntersectionObserver !== 'function') {
      setValue(target)
      return
    }
    let alive = true
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      seen.disconnect()
      counted.current = true
      let elapsed = 0
      animate((dt) => {
        if (!alive) return false
        elapsed += dt
        const t = Math.min(1, elapsed / duration)
        // easeOutExpo: 빨리 올라가 끝에서 느려진다
        setValue(t === 1 ? target : target * (1 - 2 ** (-10 * t)))
        return t < 1
      })
    })
    seen.observe(node)
    return () => {
      alive = false
      seen.disconnect()
    }
  }, [node, target, duration])

  return { ref, value }
}
