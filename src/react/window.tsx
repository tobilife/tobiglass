import { createElement, useId, useMemo, useRef, useState, type ComponentPropsWithoutRef, type KeyboardEvent, type PointerEvent, type ReactElement, type ReactNode, type Ref } from 'react'

import type { GlassOptions } from '../dom/glass'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Tokens } from './tokens'

const W = '[data-tobi=window]'
const B = '[data-tobi=window-bar]'
const C = '[data-tobi=window-controls]'
// 창 하나가 유리 판이다. 제목 막대에 창 단추(닫기·내리기·키우기, 24px 누를 자리에 13px 점)와 가운데 제목, 끝에 도구.
// 점의 기호는 단추 묶음에 손을 올리거나 단추에 초점이 올 때만 보인다. 움직이는 창은 막대를 잡아 끈다
const CSS = `${W}{display:flex;flex-direction:column;min-width:0;max-width:100%;border-radius:16px;color:var(--tobi-ink);--glass-tint:var(--tobi-panel);--glass-bevel:14;--glass-depth:24;--glass-blur:14;--glass-shadow:inset 0 0 0 1px var(--tobi-line),0 24px 60px -28px rgb(0 0 0/.55);background-color:var(--glass-tint);box-shadow:var(--glass-shadow)}${B}{display:flex;align-items:center;gap:8px;min-height:44px;padding:6px 10px;border-radius:16px 16px 0 0;box-shadow:inset 0 -1px var(--tobi-edge)}${W}[data-movable] ${B}{cursor:grab;touch-action:none;user-select:none}${B}:focus-visible,${C} button:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:-2px}${C}{display:flex}${C} button{appearance:none;display:grid;place-items:center;width:24px;height:24px;margin:0;padding:0;border:0;background:none;color:#0009;cursor:pointer}${C} button::before{content:"";grid-area:1/1;width:13px;height:13px;border-radius:50%;background:var(--_c);box-shadow:inset 0 0 0 .5px #0004}[data-control=close]{--_c:#ff5f57}[data-control=minimize]{--_c:#febc2e}[data-control=zoom]{--_c:#28c840}${C} svg{grid-area:1/1;width:9px;opacity:0}${C}:hover svg,${C} :focus-visible svg{opacity:1}@media (hover:none){${C} svg{opacity:1}}[data-tobi=window-title]{flex:1;min-width:0;margin:0;font-size:14px;font-weight:600;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}[data-tobi=window-tools]{display:flex;gap:6px}[data-tobi=window-body]{flex:1;min-height:0;overflow:auto;padding:var(--window-padding,16px)}@media (prefers-reduced-motion:reduce){${W}{transition:none}}@media (prefers-reduced-transparency:reduce){${W}{background-color:Canvas}}@media (forced-colors:active){${W},${B}{border:1px solid CanvasText}${C} button::before{forced-color-adjust:none;background:Canvas;box-shadow:inset 0 0 0 1px ButtonText}${C} svg{opacity:1;color:ButtonText}}`

export interface WindowPosition {
  x: number
  y: number
}

export interface WindowLabels {
  /** 닫기 단추. 기본 "Close". */
  close?: string
  /** 내리기 단추. 기본 "Minimize". */
  minimize?: string
  /** 키우기 단추. 기본 "Zoom". */
  zoom?: string
  /** 단추 묶음. 기본 "Window". */
  controls?: string
  /** 움직이는 창의 제목 막대. 기본 "Move window". */
  move?: string
  /** 막대에 초점이 오면 읽는 안내. */
  hint?: string
}

export type WindowProps = Omit<ComponentPropsWithoutRef<'section'>, 'title'> & {
  /** 창의 이름. 제목 막대 가운데의 제목이고, 창(영역)의 이름이 된다. */
  title: ReactNode
  /** 제목의 제목 단계. 기본 `h2`. */
  titleAs?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  /** 주면 닫기 단추가 생긴다. */
  onClose?: () => void
  /** 주면 내리기 단추가 생긴다. */
  onMinimize?: () => void
  /** 주면 키우기 단추가 생긴다. */
  onZoom?: () => void
  /** 단추와 안내의 이름 (다른 언어로). */
  labels?: WindowLabels
  /** 제목 막대 끝의 도구 (단추, 검색칸). */
  toolbar?: ReactNode
  /** 제목 막대를 끌거나, 막대에 초점을 두고 화살표로 창을 옮긴다. */
  movable?: boolean
  /** 제어하는 위치 (px, 놓인 자리에서 얼마나 옮겼나). */
  position?: WindowPosition
  /** 처음 위치. 기본 `{ x: 0, y: 0 }`. */
  defaultPosition?: WindowPosition
  /** 옮길 때마다. */
  onPositionChange?: (position: WindowPosition) => void
  /** `parent`(기본)면 부모 상자 밖으로 나가지 않는다. */
  bounds?: 'parent' | 'none'
  /** 창 유리. 기본 켜짐. */
  glass?: boolean | Partial<GlassOptions>
  ref?: Ref<HTMLElement>
}

const GLYPHS = {
  close: 'M3 3l6 6M9 3 3 9',
  minimize: 'M2.5 6h7',
  zoom: 'M6 2.5v7M2.5 6h7',
} as const

const STEP = 10
const FAR = 50
const clamp = (x: number, lo: number, hi: number): number => Math.min(Math.max(x, lo), Math.max(lo, hi))
/** 막대 안의 다른 조작 요소에서 시작한 누름은 끌기가 아니다 */
const INTERACTIVE = 'button,a,input,select,textarea,label,summary,[role=button],[contenteditable]'

/**
 * 데스크톱 창: 창 단추와 제목이 있는 막대, 그 아래 내용. 하나의 유리 판이다.
 * 이름은 제목(`aria-labelledby`)이고, 움직이는 창의 막대는 초점을 받아 화살표로 옮긴다 (Shift 면 더 멀리).
 */
export function Window({
  title,
  titleAs = 'h2',
  onClose,
  onMinimize,
  onZoom,
  labels = {},
  toolbar,
  movable = false,
  position,
  defaultPosition,
  onPositionChange,
  bounds = 'parent',
  glass = true,
  ref,
  children,
  style,
  ...props
}: WindowProps): ReactElement {
  const titleId = useId()
  const hintId = useId()
  const [own, setOwn] = useState<WindowPosition>(defaultPosition ?? { x: 0, y: 0 })
  const at = position ?? own
  // 끄는 동안 쓰는 최신 값: 렌더마다 바뀌어도 이벤트 처리기를 다시 만들지 않게
  const live = useRef({ at, position, onPositionChange, bounds })
  live.current = { at, position, onPositionChange, bounds }
  const drag = useRef<{ id: number; x: number; y: number; from: WindowPosition; origin: WindowPosition | null } | null>(null)
  const node = useRef<HTMLElement | null>(null)

  const options = useMemo(() => (typeof glass === 'object' ? glass : {}), [glass])
  const local = useGlass<HTMLElement>(options)
  const merged = useMergedRef<HTMLElement>(ref, node, local)
  const plain = useMergedRef<HTMLElement>(ref, node)

  /** 옮기지 않았을 때 창의 왼쪽 위 (화면 기준): 지금 그려진 자리에서 잰다 */
  const originOf = (element: HTMLElement): WindowPosition => {
    const box = element.getBoundingClientRect()
    return { x: box.left - live.current.at.x, y: box.top - live.current.at.y }
  }

  /** 부모 상자 안에 머물게. 끄는 동안에는 누를 때 잰 원점을 쓴다: 그리기 전에 움직임이 여러 번 와도 한계가 밀리지 않게 */
  const limit = (next: WindowPosition, origin?: WindowPosition | null): WindowPosition => {
    const element = node.current
    const parent = element?.parentElement
    if (live.current.bounds === 'none' || !element || !parent) return next
    const box = element.getBoundingClientRect()
    const outer = parent.getBoundingClientRect()
    const base = origin ?? originOf(element)
    const left = outer.left + parent.clientLeft - base.x
    const top = outer.top + parent.clientTop - base.y
    return {
      x: Math.round(clamp(next.x, left, left + parent.clientWidth - box.width)),
      y: Math.round(clamp(next.y, top, top + parent.clientHeight - box.height)),
    }
  }

  const moveTo = (next: WindowPosition, origin?: WindowPosition | null): void => {
    const to = limit(next, origin)
    const { at: now, position: controlled, onPositionChange: changed } = live.current
    if (to.x === now.x && to.y === now.y) return
    live.current.at = to
    if (controlled === undefined) setOwn(to)
    changed?.(to)
  }

  const onPointerDown = (event: PointerEvent<HTMLElement>): void => {
    if (!movable || drag.current || (event.pointerType === 'mouse' && event.button !== 0)) return
    // 제목 막대 안의 단추나 입력에서 시작한 누름은 끌기가 아니다 (막대 밖 조상은 따지지 않는다)
    const hit = (event.target as Element).closest(INTERACTIVE)
    if (hit && hit !== event.currentTarget && event.currentTarget.contains(hit)) return
    const origin = node.current ? originOf(node.current) : null
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, from: live.current.at, origin }
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }
  const onPointerMove = (event: PointerEvent<HTMLElement>): void => {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    moveTo({ x: d.from.x + event.clientX - d.x, y: d.from.y + event.clientY - d.y }, d.origin)
  }
  const onPointerEnd = (event: PointerEvent<HTMLElement>): void => {
    if (drag.current?.id !== event.pointerId) return
    drag.current = null
  }
  const onKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    if (!movable || event.target !== event.currentTarget) return
    const step = event.shiftKey ? FAR : STEP
    const by = ({ ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] } as Record<string, [number, number]>)[event.key]
    if (!by) return
    event.preventDefault()
    moveTo({ x: live.current.at.x + by[0], y: live.current.at.y + by[1] })
  }

  const buttons = (
    [
      ['close', onClose, labels.close ?? 'Close'],
      ['minimize', onMinimize, labels.minimize ?? 'Minimize'],
      ['zoom', onZoom, labels.zoom ?? 'Zoom'],
    ] as const
  ).filter(([, handler]) => handler)

  return (
    <>
      <Tokens />
      <Style name="window" css={CSS} />
      <section
        aria-labelledby={titleId}
        {...props}
        ref={glass ? merged : plain}
        data-tobi="window"
        data-movable={movable ? '' : undefined}
        style={movable || position || defaultPosition ? { translate: `${at.x}px ${at.y}px`, ...style } : style}
      >
        <div
          data-tobi="window-bar"
          {...(movable
            ? {
                tabIndex: 0,
                role: 'group',
                'aria-roledescription': 'movable title bar',
                'aria-label': labels.move ?? 'Move window',
                'aria-describedby': hintId,
                onPointerDown,
                onPointerMove,
                onPointerUp: onPointerEnd,
                onPointerCancel: onPointerEnd,
                onLostPointerCapture: onPointerEnd,
                onKeyDown,
              }
            : {})}
        >
          {buttons.length > 0 && (
            <div data-tobi="window-controls" role="group" aria-label={labels.controls ?? 'Window'}>
              {buttons.map(([kind, handler, label]) => (
                <button key={kind} type="button" data-control={kind} aria-label={label} onClick={handler}>
                  <svg viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                    <path d={GLYPHS[kind]} />
                  </svg>
                </button>
              ))}
            </div>
          )}
          {createElement(titleAs, { id: titleId, 'data-tobi': 'window-title' }, title)}
          {toolbar != null && <div data-tobi="window-tools">{toolbar}</div>}
          {/* 숨긴 안내: aria-describedby 는 숨은 요소도 읽는다 */}
          {movable && (
            <span id={hintId} data-tobi="window-hint" hidden>
              {labels.hint ?? 'Arrow keys move the window. Hold Shift to move it further.'}
            </span>
          )}
        </div>
        <div data-tobi="window-body">{children}</div>
      </section>
    </>
  )
}
