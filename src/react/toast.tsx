import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { TOAST_AWAY, TOAST_BOX, TOAST_MOVE, toastDots } from '../dom/skins/toast'
import { useGlass } from './use-glass'
import { Style } from './parts'
import { createToaster, toast, Toast, ToastAction, ToastClose, ToastDescription, ToastRegion, ToastTitle, type ToastRegionProps } from './sdk/toast'

const R = '[data-tobi=toaster]'
const T = `${R} [data-slot=toast]`
// 자리는 UI SDK가 단 data-side·data-align에서, 카드 한 장은 <tobi-toaster>와 같은 스킨에서
const CSS = `${R}{position:fixed;inset:auto;z-index:60;box-sizing:border-box;width:min(380px,100vw);margin:0;padding:16px;border:0;background:none;overflow:visible;font:14px/1.4 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}${R}[data-side=bottom]{bottom:0}${R}[data-side=top]{top:0}${R}[data-align=end]{inset-inline-end:0}${R}[data-align=start]{inset-inline-start:0}${R}[data-align=center]{left:50%;translate:-50%}${R} [data-slot=toast-list]{display:flex;flex-direction:column;gap:10px;margin:0;padding:0;list-style:none}${R}[data-side=bottom] [data-slot=toast-list]{flex-direction:column-reverse}${T}{${TOAST_BOX};display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:4px 12px;transition:${TOAST_MOVE}}${T}:is([data-starting-style],[data-ending-style]){${TOAST_AWAY}}${R}[data-side=top] [data-slot=toast]:is([data-starting-style],[data-ending-style]){translate:0 -16px}${toastDots(T)}${R} .text{min-width:0}${R} [data-slot=toast-title]{margin:0;font-weight:600;overflow-wrap:anywhere}${R} [data-slot=toast-description]{margin:0;opacity:.8;overflow-wrap:anywhere}${R} .buttons{display:flex;gap:6px;align-items:center}${R} :is([data-slot=toast-action],[data-slot=toast-close]){appearance:none;border:0;font:inherit;color:inherit;cursor:pointer;border-radius:999px;background:rgb(255 255 255/.16);padding:6px 12px;font-weight:600}${R} [data-slot=toast-close]{width:28px;height:28px;padding:6px;background:transparent;opacity:.7}${R} [data-slot=toast-close] svg{display:block;width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}${R} :is([data-slot=toast-action],[data-slot=toast-close]):hover{opacity:1;background:rgb(255 255 255/.24)}${R} :is([data-slot=toast-action],[data-slot=toast-close]):focus-visible{outline:2px solid currentColor;outline-offset:2px}@media (prefers-reduced-motion:reduce){${T}{transition:opacity .15s}${R} [data-slot=toast]:is([data-starting-style],[data-ending-style]){translate:0 0;scale:1}}@media (forced-colors:active){${T}{border:1px solid CanvasText}}`

const X = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)

/** 토스트 한 장: 짙은 유리 위에 종류 점, 제목·설명, 동작 버튼과 닫기. */
function GlassToast({ glass, closeLabel, ...props }: ComponentProps<typeof Toast> & { glass?: Partial<GlassOptions>; closeLabel: string }): ReactElement {
  const ref = useGlass<HTMLLIElement>(glass)
  return (
    <Toast {...props} ref={ref}>
      <span className="dot" aria-hidden="true" />
      <div className="text">
        <ToastTitle />
        <ToastDescription />
      </div>
      <div className="buttons">
        <ToastAction />
        <ToastClose aria-label={closeLabel}>{X}</ToastClose>
      </div>
    </Toast>
  )
}

export type ToasterProps = ToastRegionProps & {
  /** 토스트마다의 유리 옵션. */
  glass?: Partial<GlassOptions>
  /** 닫기 버튼의 이름. 기본 `Close`. */
  closeLabel?: string
}

/**
 * 토스트가 뜨는 자리. 페이지에 한 번 두고, 어디서든 `toast('저장했어요')`, `toast.success(…)`로 띄운다.
 * 동작(쌓기, 타이머와 멈춤, 밀어서 닫기, 화면 읽기 알림)은 UI SDK의 Toast, 카드 모양은 `<tobi-toaster>`와 같은 스킨.
 * `children`을 주면 토스트를 직접 그린다 (UI SDK의 `ToastRegion`과 같다).
 */
export function Toaster({ glass, closeLabel = 'Close', children, ...props }: ToasterProps): ReactElement {
  return (
    <>
      <Style name="toast" css={CSS} />
      <ToastRegion {...props} data-tobi="toaster">
        {children ?? (() => <GlassToast glass={glass} closeLabel={closeLabel} />)}
      </ToastRegion>
    </>
  )
}

export { createToaster, toast, Toast, ToastAction, ToastClose, ToastDescription, ToastTitle }
