import { useMemo, type ComponentProps, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { DIALOG_SCRIM } from '../dom/skins/dialog'
import { useGlass } from './use-glass'
import { keyOf, Style, useMergedRef } from './parts'
import {
  Drawer,
  DrawerBackdrop as Backdrop,
  DrawerClose as BottomSheetClose,
  DrawerContent as Content,
  DrawerDescription as BottomSheetDescription,
  DrawerHandle as Handle,
  type DrawerProps,
  DrawerTitle as BottomSheetTitle,
  DrawerTrigger as BottomSheetTrigger,
  type SnapPoint,
} from './sdk/bottom-sheet'
import { mapChildren, Tokens } from './tokens'

const C = '[data-slot=drawer-content][data-tobi=bottom-sheet]'
const K = '[data-slot=drawer-backdrop][data-tobi=bottom-sheet]'
const H = `${C} [data-slot=drawer-handle]`
const X = '[data-tobi=bottom-sheet-close]'
// iOS의 시트: 아래에서 올라와 멈춤 지점(detent)에 선다. 판은 큰 지점의 높이로 그려 두고 UI SDK가 그만큼 밀어 올린다.
// 끌기, 튕김, 막의 옅어짐은 UI SDK가 직접 움직인다(줄인 움직임에서는 옅어지기만 한다): 여기서는 자리와 모양만
const CSS = `${K}{position:fixed;inset:0;z-index:50;background:${DIALOG_SCRIM}}${K}[data-hidden]{display:none}[data-slot=drawer-viewport]:has(>[data-tobi=bottom-sheet]){position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;pointer-events:none}${C}{position:relative;box-sizing:border-box;display:flex;flex-direction:column;gap:12px;flex:none;width:min(var(--bottom-sheet-width,720px),100%);height:var(--bottom-sheet-height,calc(100dvh - 40px));padding:6px var(--bottom-sheet-padding,24px) calc(var(--bottom-sheet-padding,24px) + env(safe-area-inset-bottom));overflow:auto;overscroll-behavior:contain;outline:none;pointer-events:auto;border-radius:var(--bottom-sheet-radius,32px) var(--bottom-sheet-radius,32px) 0 0;color:var(--tobi-ink);--glass-tint:var(--bottom-sheet-tint,var(--tobi-panel));--glass-blur:16;--glass-bevel:20;--glass-depth:34;--glass-shadow:0 -20px 60px -20px rgb(0 0 0/.45);background-color:var(--glass-tint);box-shadow:var(--glass-shadow)}${H}{appearance:none;position:relative;flex:none;align-self:center;width:40px;height:5px;margin:4px 0 6px;padding:0;border:0;border-radius:999px;background:var(--tobi-edge);cursor:grab;touch-action:none}${H}::before{content:"";position:absolute;inset:-10px -12px -29px}${H}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:4px}${C} [data-slot=drawer-title]{margin:0;padding-inline-end:48px;font-size:20px;font-weight:700;letter-spacing:-.01em;line-height:1.3}${C} [data-slot=drawer-description]{margin:0;color:var(--tobi-soft);font-size:15px;line-height:1.55}${X}{appearance:none;position:absolute;top:14px;inset-inline-end:14px;display:grid;place-items:center;width:44px;height:44px;margin:0;padding:0;border:0;border-radius:999px;background:color-mix(in srgb,var(--tobi-ink) 8%,transparent);color:var(--tobi-ink);cursor:pointer;transition:background-color var(--tobi-dur-1,.15s)}${X}:hover{background:color-mix(in srgb,var(--tobi-ink) 14%,transparent)}${X} svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}${X}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px}@media (prefers-reduced-motion:reduce){${X}{transition:none}}@media (prefers-reduced-transparency:reduce){${C}{background-color:Canvas}${X}{background:color-mix(in srgb,CanvasText 10%,Canvas)}}@media (forced-colors:active){${C}{border:1px solid CanvasText}${H}{forced-color-adjust:none;background:CanvasText}${X}{border:1px solid ButtonText}${H}:focus-visible,${X}:focus-visible{outline-color:Highlight}}`

/** 멈춤 지점: `medium`은 화면의 반, `large`는 판의 높이 전부. UI SDK의 멈춤 지점(비율, px, rem, %, `content`)도 그대로 받는다. */
export type Detent = 'medium' | 'large' | SnapPoint

type Details = Parameters<NonNullable<DrawerProps['onSnapPointChange']>>[1]

export type BottomSheetProps = Omit<DrawerProps, 'side' | 'snapPoints' | 'snapPoint' | 'defaultSnapPoint' | 'onSnapPointChange' | 'modalAbove'> & {
  /** 설 수 있는 지점, 작은 것부터. 기본 `['medium', 'large']`. */
  detents?: Detent[]
  /** 지금 선 지점. 주면 제어한다. */
  detent?: Detent | null
  /** 열릴 때 설 지점. 기본은 첫 지점. */
  defaultDetent?: Detent
  /** 다른 지점으로 옮겨 섰을 때. `detents`에 쓴 이름 그대로 받는다. */
  onDetentChange?: (detent: Detent, details: Details) => void
  /** 이 지점까지는 뒤 페이지를 어둡게 하지 않고 쓸 수 있게 둔다(지도 앱처럼). 그 위로 올리면 모달이 된다. */
  undimmedUntil?: Detent
}

const snap = (detent: Detent): SnapPoint => (detent === 'medium' ? 0.5 : detent === 'large' ? 'content' : detent)

/** 아래에서 올라오는 시트. 손잡이를 끌거나 누르거나 화살표 키로 멈춤 지점 사이를 오간다. 동작은 UI SDK의 Drawer. */
export function BottomSheet({ detents = ['medium', 'large'], detent, defaultDetent, onDetentChange, undimmedUntil, ...props }: BottomSheetProps): ReactElement {
  const key = keyOf(detents)
  // 매 렌더 새 배열을 넘기지 않는다: 값이 같으면 같은 배열
  const points = useMemo(() => detents.map(snap), [key])
  return (
    <Drawer
      {...props}
      side="bottom"
      snapPoints={points}
      snapPoint={detent === undefined ? undefined : detent === null ? null : snap(detent)}
      defaultSnapPoint={defaultDetent === undefined ? undefined : snap(defaultDetent)}
      modalAbove={undimmedUntil === undefined ? undefined : snap(undimmedUntil)}
      onSnapPointChange={onDetentChange && ((point, details) => onDetentChange(detents[points.indexOf(point)] ?? point, details))}
    />
  )
}

export type BottomSheetContentProps = ComponentProps<typeof Content> & {
  /** 판 유리 옵션. */
  glass?: Partial<GlassOptions>
  /** 위쪽 손잡이의 이름. 기본 "Resize". `false`면 뺀다. */
  handle?: boolean | string
  /** 위 끝 모서리의 닫기 단추 이름. 기본 "Close". `false`면 뺀다. */
  closeLabel?: string | false
}

/**
 * 아래 시트의 유리판. 맨 위에 손잡이(누르면 다음 지점, 화살표·Home·End로 오간다), 위 끝 모서리에 닫기 단추.
 * 닫기는 내용 뒤에 두어 Tab의 마지막이다.
 */
export function BottomSheetContent({ glass, handle = true, closeLabel = 'Close', children, ref, ...props }: BottomSheetContentProps): ReactElement {
  const local = useGlass<HTMLDivElement>(glass)
  const merged = useMergedRef(ref, local)
  const grip = handle !== false && <Handle aria-label={typeof handle === 'string' ? handle : 'Resize'} />
  const close = closeLabel !== false && (
    <BottomSheetClose data-tobi="bottom-sheet-close" aria-label={closeLabel}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </BottomSheetClose>
  )
  return (
    <>
      <Tokens />
      <Style name="bottom-sheet" css={CSS} />
      <Backdrop data-tobi="bottom-sheet" />
      <Content {...props} data-tobi="bottom-sheet" ref={merged}>
        {mapChildren(children, (node) => (
          <>
            {grip}
            {node}
            {close}
          </>
        ))}
      </Content>
    </>
  )
}

export { BottomSheetClose, BottomSheetDescription, BottomSheetTitle, BottomSheetTrigger }
