import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { DIALOG_SCRIM } from '../dom/skins/dialog'
import { useGlass } from './use-glass'
import { Style, useMergedRef, withParts } from './parts'
import { Drawer, DrawerBackdrop, DrawerClose, DrawerContent as Content, DrawerDescription, DrawerHandle, DrawerTitle, DrawerTrigger } from './sdk/drawer'
import { Tokens } from './tokens'

const D = '[data-tobi=drawer]'
// 끌기·튕김·막의 옅어짐은 UI SDK가 직접 움직인다: 여기서는 자리와 모양만
const CSS = `[data-slot=drawer-backdrop]${D}{position:fixed;inset:0;z-index:50;background:${DIALOG_SCRIM}}[data-slot=drawer-backdrop]${D}[data-hidden]{display:none}[data-slot=drawer-viewport]{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;justify-content:flex-end;pointer-events:none}[data-slot=drawer-viewport][data-side=top]{justify-content:flex-start}[data-slot=drawer-viewport]>*{pointer-events:auto}[data-slot=drawer-content]${D}{position:relative;box-sizing:border-box;display:flex;flex-direction:column;gap:12px;width:min(var(--drawer-width,640px),100%);max-height:85dvh;margin-inline:auto;padding:10px var(--drawer-padding,24px) calc(var(--drawer-padding,24px) + env(safe-area-inset-bottom));overflow:auto;overscroll-behavior:contain;outline:none;border-radius:var(--drawer-radius,32px) var(--drawer-radius,32px) 0 0;color:var(--tobi-ink);--glass-tint:var(--drawer-tint,var(--tobi-panel));--glass-blur:14;--glass-bevel:20;--glass-depth:34;--glass-shadow:0 -20px 60px -20px rgb(0 0 0/.45)}[data-slot=drawer-viewport][data-side=top] ${D}{border-radius:0 0 var(--drawer-radius,32px) var(--drawer-radius,32px)}${D} [data-slot=drawer-handle]{appearance:none;flex:none;align-self:center;width:44px;height:5px;margin:0 0 6px;padding:0;border:0;border-radius:999px;background:var(--tobi-edge);cursor:grab;touch-action:none}${D} [data-slot=drawer-handle]:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:4px}${D} [data-slot=drawer-title]{margin:0;font-size:20px;font-weight:700;letter-spacing:-.01em}${D} [data-slot=drawer-description]{margin:0;color:var(--tobi-soft);font-size:15px;line-height:1.55}@media (forced-colors:active){[data-slot=drawer-content]${D}{border:1px solid CanvasText}}`

export type DrawerContentProps = ComponentProps<typeof Content> & {
  /** 판 유리 옵션. */
  glass?: Partial<GlassOptions>
  /** 위쪽 손잡이: 누르거나 화살표로 멈춤 지점을 옮긴다. 문자열이면 그 이름(기본 `Resize`), `false`면 뺀다. */
  handle?: boolean | string
}

/**
 * 화면 가장자리에서 올라오는 유리 판 (템플릿의 시트). 동작(끌어 닫기, 멈춤 지점, 초점, Esc)은 UI SDK의 Drawer.
 */
export function DrawerContent({ glass, handle = true, children, ref, ...props }: DrawerContentProps): ReactElement {
  const local = useGlass<HTMLDivElement>(glass)
  const merged = useMergedRef(ref, local)
  return (
    <>
      <Tokens />
      <Style name="drawer" css={CSS} />
      <DrawerBackdrop data-tobi="drawer" />
      <Content {...props} data-tobi="drawer" ref={merged}>
        {withParts(handle !== false && <DrawerHandle aria-label={typeof handle === 'string' ? handle : 'Resize'} />, children)}
      </Content>
    </>
  )
}

export { Drawer, DrawerClose, DrawerDescription, DrawerTitle, DrawerTrigger }
