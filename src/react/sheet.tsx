import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { DIALOG_SCRIM } from '../dom/skins/dialog'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Drawer, DrawerBackdrop as Backdrop, DrawerClose as SheetClose, DrawerContent as Content, DrawerDescription as SheetDescription, type DrawerProps, DrawerTitle as SheetTitle, DrawerTrigger as SheetTrigger } from './sdk/sheet'
import { mapChildren, Tokens } from './tokens'

const C = '[data-slot=drawer-content][data-tobi=sheet]'
const K = '[data-slot=drawer-backdrop][data-tobi=sheet]'
const X = '[data-tobi=sheet-close]'
// 글 쓰는 방향의 옆에서 들어오는 전체 높이 유리판. 끌기와 열고 닫힘은 UI SDK가 직접 움직인다(줄인 움직임에서는 옅어지기만 한다): 여기서는 자리와 모양만.
// 판의 자리는 UI SDK가 푼 실제 변(data-side=left|right)으로 정한다
const CSS = `${K}{position:fixed;inset:0;z-index:50;background:${DIALOG_SCRIM}}${K}[data-hidden]{display:none}[data-slot=drawer-viewport]:has(>[data-tobi=sheet]){position:fixed;inset:0;z-index:50;display:flex;flex-direction:row;align-items:stretch;justify-content:flex-start;pointer-events:none}${C}{position:relative;box-sizing:border-box;display:flex;flex-direction:column;gap:12px;width:min(var(--sheet-width,380px),calc(100vw - 40px));max-height:100dvh;padding:calc(20px + env(safe-area-inset-top)) var(--sheet-padding,24px) calc(var(--sheet-padding,24px) + env(safe-area-inset-bottom));overflow:auto;overscroll-behavior:contain;outline:none;pointer-events:auto;color:var(--tobi-ink);--glass-tint:var(--sheet-tint,var(--tobi-panel));--glass-blur:16;--glass-bevel:20;--glass-depth:34;--glass-shadow:0 0 60px -20px rgb(0 0 0/.5);background-color:var(--glass-tint);box-shadow:var(--glass-shadow)}${C}[data-side=right]{margin-left:auto;border-radius:var(--sheet-radius,28px) 0 0 var(--sheet-radius,28px)}${C}[data-side=left]{margin-right:auto;border-radius:0 var(--sheet-radius,28px) var(--sheet-radius,28px) 0}${C} [data-slot=drawer-title]{margin:0;padding-inline-end:48px;font-size:20px;font-weight:700;letter-spacing:-.01em;line-height:1.3}${C} [data-slot=drawer-description]{margin:0;color:var(--tobi-soft);font-size:15px;line-height:1.55}${X}{appearance:none;position:absolute;top:calc(12px + env(safe-area-inset-top));inset-inline-end:12px;display:grid;place-items:center;width:44px;height:44px;margin:0;padding:0;border:0;border-radius:999px;background:color-mix(in srgb,var(--tobi-ink) 8%,transparent);color:var(--tobi-ink);cursor:pointer;transition:background-color var(--tobi-dur-1,.15s)}${X}:hover{background:color-mix(in srgb,var(--tobi-ink) 14%,transparent)}${X} svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}${X}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px}[data-tobi=sheet-footer]{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:10px;margin-top:auto;padding-top:12px}@media (prefers-reduced-motion:reduce){${X}{transition:none}}@media (prefers-reduced-transparency:reduce){${C}{background-color:Canvas}${X}{background:color-mix(in srgb,CanvasText 10%,Canvas)}}@media (forced-colors:active){${C}{border:1px solid CanvasText}${X}{border:1px solid ButtonText}${X}:focus-visible{outline-color:Highlight}}`

export type SheetProps = Omit<DrawerProps, 'side' | 'snapPoints' | 'snapPoint' | 'defaultSnapPoint' | 'onSnapPointChange' | 'modalAbove'> & {
  /** 들어오는 변: `end`(글 끝 쪽, 왼쪽에서 오른쪽 문서에서는 오른쪽)나 `start`. 기본 `end`. */
  side?: 'start' | 'end'
}

/** 화면 옆에서 들어오는 시트. 오른쪽에서 왼쪽으로 쓰는 문서에서는 변이 뒤집힌다. 동작은 UI SDK의 Drawer. */
export function Sheet({ side = 'end', ...props }: SheetProps): ReactElement {
  return <Drawer {...props} side={side} />
}

export type SheetContentProps = ComponentProps<typeof Content> & {
  /** 판 유리 옵션. */
  glass?: Partial<GlassOptions>
  /** 위 끝 모서리의 닫기 단추 이름. 기본 "Close". `false`면 뺀다 (그때는 닫을 단추를 직접 둔다). */
  closeLabel?: string | false
}

/**
 * 전체 높이의 유리판. 닫기 단추는 내용 뒤에 두고 위 끝 모서리에 그린다: 열리면 초점이 내용의 첫 칸으로 가고, 닫기는 Tab의 마지막이다.
 * 동작(끌어 닫기, 초점 가두기, Esc, 바깥 누르기, 뒤 페이지 잠금)은 UI SDK의 Drawer.
 */
export function SheetContent({ glass, closeLabel = 'Close', children, ref, ...props }: SheetContentProps): ReactElement {
  const local = useGlass<HTMLDivElement>(glass)
  const merged = useMergedRef(ref, local)
  const close = closeLabel !== false && (
    <SheetClose data-tobi="sheet-close" aria-label={closeLabel}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </SheetClose>
  )
  return (
    <>
      <Tokens />
      <Style name="sheet" css={CSS} />
      <Backdrop data-tobi="sheet" />
      <Content {...props} data-tobi="sheet" ref={merged}>
        {mapChildren(children, (node) => (
          <>
            {node}
            {close}
          </>
        ))}
      </Content>
    </>
  )
}

/** 아래쪽 단추 줄. 판 바닥으로 밀리고 끝으로 붙는다. */
export const SheetFooter = (props: ComponentProps<'div'>): ReactElement => <div {...props} data-tobi="sheet-footer" />

export { SheetClose, SheetDescription, SheetTitle, SheetTrigger }
