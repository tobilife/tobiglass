import { useEffect, useMemo, useRef, type ComponentProps, type ReactElement, type ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Toolbar as Root, ToolbarButton as Button, ToolbarSeparator as Separator } from './sdk/dock'
import { Tokens } from './tokens'

const D = '[data-tobi=dock]'
const I = '[data-tobi=dock-item]'
const S = '[data-slot=dock-'
// 유리 선반 하나에 앱 단추가 줄지어 선다. 손이 가까운 단추일수록 커지고(--_m), 이름표는 손이나 초점이 오면 위에 뜬다.
// 열린 앱은 아래에 점, 알림 수는 오른쪽 위 붉은 알약
const CSS = `${D}{display:inline-flex;align-items:flex-end;gap:6px;max-width:100%;padding:6px;border-radius:24px;color:var(--tobi-ink);--glass-tint:var(--tobi-tint);--glass-bevel:14;--glass-depth:22;--glass-blur:8;--glass-shadow:inset 0 0 0 1px var(--tobi-line),0 14px 36px -18px rgb(0 0 0/.5);background-color:var(--glass-tint);box-shadow:var(--glass-shadow)}${D}[data-orientation=vertical]{flex-direction:column}${I}{position:relative;appearance:none;display:grid;place-items:center;min-width:44px;min-height:44px;margin:0;padding:2px;border:0;border-radius:14px;background:none;font:inherit;color:inherit;cursor:pointer;scale:var(--_m,1);transform-origin:50% 100%;transition:scale .15s}${D}[data-orientation=vertical] ${I}{transform-origin:0 50%}${D}[data-orientation=vertical] ${I}:dir(rtl){transform-origin:100% 50%}${I}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px}${I}[data-disabled]{opacity:.45;cursor:not-allowed}${S}icon]{display:grid;width:var(--dock-size,48px);height:var(--dock-size,48px)}${S}icon]>*{width:100%;height:100%}${S}label]{position:absolute;bottom:calc(100% + 10px);padding:5px 10px;border-radius:8px;background:var(--tobi-ink);color:Canvas;font-size:12px;font-weight:600;white-space:nowrap;pointer-events:none;opacity:0}${D}[data-orientation=vertical] ${S}label]{bottom:auto;inset-inline-start:calc(100% + 10px)}${I}:hover ${S}label],${I}:focus-visible ${S}label]{opacity:1}${I}[data-running]::after{content:"";position:absolute;bottom:-3px;width:4px;height:4px;border-radius:50%;background:currentColor}${S}badge]{position:absolute;top:-2px;inset-inline-end:-2px;min-width:20px;padding:0 6px;box-sizing:border-box;border-radius:999px;background:#d70015;color:#fff;font-size:12px;font-weight:700;line-height:20px}[data-tobi=dock-separator]{align-self:stretch;width:1px;margin:6px 4px;background:var(--tobi-edge)}[data-tobi=dock-separator][data-orientation=horizontal]{width:auto;height:1px}@media (prefers-reduced-motion:reduce){${I}{transition:none;scale:1}}@media (prefers-reduced-transparency:reduce){${D}{background-color:Canvas}}@media (forced-colors:active){${D},${S}label]{border:1px solid CanvasText}${S}badge]{forced-color-adjust:none;background:Highlight;color:HighlightText}}`

export type DockProps = Omit<ComponentProps<typeof Root>, 'aria-label'> & {
  /** 무엇이 모인 선반인가 (예: "Apps"). 막대의 이름이다. */
  label: string
  /** 손이 가까운 단추를 키운다 (마우스만, 줄인 움직임에서는 꺼진다). 기본 켜짐. */
  magnify?: boolean
  /** 선반 유리. 기본 켜짐. */
  glass?: boolean | Partial<GlassOptions>
}

/** 가장 크게 키우는 배율과 손이 닿는 거리 (단추 폭의 배수) */
const GROW = 0.45
const REACH = 2.5

/**
 * 앱과 바로가기의 유리 선반. 탭 자리는 하나, 화살표와 Home·End 로 옮겨 다닌다 (UI SDK Toolbar).
 * 마우스를 올리면 가까운 단추가 부드럽게 커진다. 줄인 움직임에서는 커지지 않는다.
 */
export function Dock({ label, magnify = true, glass = true, ref, onPointerMove, onPointerLeave, ...props }: DockProps): ReactElement {
  const options = useMemo(() => (typeof glass === 'object' ? glass : {}), [glass])
  const local = useGlass<HTMLDivElement>(options)
  const node = useRef<HTMLDivElement | null>(null)
  const merged = useMergedRef<HTMLDivElement>(ref, node, local)
  const plain = useMergedRef<HTMLDivElement>(ref, node)
  const frame = useRef(0)
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const items = (): HTMLElement[] => [...(node.current?.querySelectorAll<HTMLElement>('[data-tobi=dock-item]') ?? [])]
  const settle = (): void => {
    cancelAnimationFrame(frame.current)
    for (const item of items()) item.style.removeProperty('--_m')
  }
  const grow: NonNullable<DockProps['onPointerMove']> = (event) => {
    onPointerMove?.(event)
    if (!magnify || event.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const { clientX, clientY } = event
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      const across = node.current?.getAttribute('aria-orientation') !== 'vertical'
      for (const item of items()) {
        // 커지는 축의 가운데는 그대로다 (가로는 아래 가운데, 세로는 시작 변 가운데에서 커진다): 커진 상자로 재도 흔들리지 않는다
        const box = item.getBoundingClientRect()
        const size = across ? item.offsetWidth : item.offsetHeight
        const center = across ? box.left + box.width / 2 : box.top + box.height / 2
        const distance = Math.abs((across ? clientX : clientY) - center) / (size || 1)
        const t = Math.max(0, 1 - distance / REACH)
        item.style.setProperty('--_m', (1 + GROW * t * t * (3 - 2 * t)).toFixed(3))
      }
    })
  }

  return (
    <>
      <Tokens />
      <Style name="dock" css={CSS} />
      <Root
        aria-label={label}
        {...props}
        data-tobi="dock"
        data-magnify={magnify ? '' : undefined}
        ref={glass ? merged : plain}
        onPointerMove={grow}
        onPointerLeave={(event) => {
          onPointerLeave?.(event)
          settle()
        }}
      />
    </>
  )
}

export type DockItemProps = Omit<ComponentProps<typeof Button>, 'aria-label' | 'children'> & {
  /** 앱 이름. 단추의 이름이고, 손이나 초점이 오면 위에 뜬다. */
  label: string
  /** 아이콘 (svg, img, `<tobi-icon>`). 화면 읽기에서는 숨긴다. */
  children?: ReactNode
  /** 열려 있는 앱: 아래에 점을 찍고 이름 뒤에 읽는다. */
  running?: boolean
  /** 알림 수나 짧은 표시. 이름 뒤에 읽는다. */
  badge?: number | string
  /** `running` 을 읽는 말. 기본 "open". */
  runningLabel?: string
  /** 표시를 읽는 말. 기본 표시 그대로. */
  badgeLabel?: string
}

/** 선반의 앱 단추. 진짜 `<button>`; 이름은 `label` 과 상태, 표시를 이은 것이다. */
export function DockItem({ label, children, running = false, badge, runningLabel = 'open', badgeLabel, ...props }: DockItemProps): ReactElement {
  const shown = badge !== undefined && badge !== '' && badge !== 0
  const name = [label, running ? runningLabel : '', shown ? (badgeLabel ?? String(badge)) : ''].filter(Boolean).join(', ')
  return (
    <Button {...props} aria-label={name} data-tobi="dock-item" data-running={running ? '' : undefined}>
      <span data-slot="dock-icon" aria-hidden="true">
        {children}
      </span>
      <span data-slot="dock-label" aria-hidden="true">
        {label}
      </span>
      {shown && (
        <span data-slot="dock-badge" aria-hidden="true">
          {badge}
        </span>
      )}
    </Button>
  )
}

/** 앱 무리 사이의 가는 선. 선반을 가로지른다. */
export const DockSeparator = (props: ComponentProps<typeof Separator>): ReactElement => <Separator {...props} data-tobi="dock-separator" />
