import { Children, type ComponentProps, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { DIALOG_AWAY, DIALOG_MOVE, DIALOG_SCRIM } from '../dom/skins/dialog'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { AlertDialog, AlertDialogBackdrop as Backdrop, AlertDialogClose as Close, AlertDialogContent as Content, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from './sdk/alert-dialog'
import { Tokens } from './tokens'

const P = '[data-slot=alert-dialog-content][data-tobi=alert-dialog]'
const K = '[data-slot=alert-dialog-backdrop][data-tobi=alert-dialog]'
const B = '[data-tobi=alert-dialog-action]'
// 애플의 경고창: 좁은 유리판 가운데에 제목과 한두 줄, 아래에 알약 단추. 둘이면 나란히, 하나나 셋이면 세로로 쌓는다
const CSS = `${K}{position:fixed;inset:0;z-index:50;background:${DIALOG_SCRIM};transition:opacity .22s ease-out}${K}:is([data-starting-style],[data-ending-style]){opacity:0}${P}{box-sizing:border-box;position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;gap:6px;width:min(var(--alert-dialog-width,320px),calc(100vw - 48px));height:fit-content;max-height:calc(100dvh - 48px);margin:auto;padding:22px 20px 20px;overflow:auto;overscroll-behavior:contain;border:0;border-radius:var(--alert-dialog-radius,34px);outline:none;color:var(--tobi-ink);text-align:center;--glass-tint:var(--alert-dialog-tint,var(--tobi-panel));--glass-blur:16;--glass-bevel:20;--glass-depth:34;--glass-shadow:0 30px 80px -20px rgb(0 0 0/.55),0 2px 6px rgb(0 0 0/.2);background-color:var(--glass-tint);box-shadow:var(--glass-shadow);transition:${DIALOG_MOVE}}${P}:is([data-starting-style],[data-ending-style]){${DIALOG_AWAY}}${P} [data-slot=alert-dialog-title]{margin:0;font-size:17px;font-weight:650;letter-spacing:-.01em;line-height:1.3}${P} [data-slot=alert-dialog-description]{margin:0;color:var(--tobi-soft);font-size:14px;line-height:1.45}[data-tobi=alert-dialog-actions]{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:10px;margin-top:14px}[data-tobi=alert-dialog-actions][data-stacked]{grid-auto-flow:row}${B}{appearance:none;box-sizing:border-box;min-width:0;min-height:48px;margin:0;padding:6px 16px;border:0;border-radius:999px;font:inherit;font-size:16px;font-weight:550;line-height:1.2;color:var(--tobi-ink);background:color-mix(in srgb,var(--tobi-ink) 9%,transparent);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:scale var(--tobi-dur-1,.15s)}${B}:active{scale:.97}${B}[data-tone=default]{background:var(--tobi-accent);color:var(--tobi-on-accent)}${B}[data-tone=cancel]{font-weight:650}${B}[data-tone=destructive]{color:var(--tobi-danger)}${B}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px}${B}[data-tone=default]:focus-visible{outline-color:var(--tobi-ink)}${B}[aria-disabled=true]{opacity:.55;cursor:progress}@media (prefers-reduced-motion:reduce){${K},${P}{transition:opacity .15s}${P}:is([data-starting-style],[data-ending-style]){scale:1;translate:0 0}${B}{transition:none}${B}:active{scale:1}}@media (prefers-reduced-transparency:reduce){${P}{background-color:Canvas}${B}:not([data-tone=default]){background:color-mix(in srgb,CanvasText 10%,Canvas)}}@media (forced-colors:active){${P}{border:1px solid CanvasText}${B}{border:1px solid ButtonText}${B}:focus-visible{outline-color:Highlight}}`

export type AlertDialogContentProps = ComponentProps<typeof Content> & {
  /** 판 유리 옵션. */
  glass?: Partial<GlassOptions>
}

/**
 * 답을 기다리는 경고창: 역할은 alertdialog, 이름은 제목, 설명은 본문. 동작(초점 가두기, Esc, 뒤 페이지 잠금)은 UI SDK의 AlertDialog.
 * 바깥을 눌러도 닫히지 않는다: 단추 가운데 하나로 답해야 한다.
 */
export function AlertDialogContent({ glass, ref, ...props }: AlertDialogContentProps): ReactElement {
  const local = useGlass<HTMLDivElement>(glass)
  const merged = useMergedRef(ref, local)
  return (
    <>
      <Tokens />
      <Style name="alert-dialog" css={CSS} />
      <Backdrop data-tobi="alert-dialog" />
      <Content {...props} data-tobi="alert-dialog" ref={merged} />
    </>
  )
}

export type AlertDialogActionsProps = ComponentProps<'div'> & {
  /** 단추를 세로로 쌓는다. 기본은 둘이면 나란히, 하나나 셋 이상이면 세로. */
  stacked?: boolean
}

/** 답 단추 줄. 오른쪽에서 왼쪽으로 쓰는 문서에서는 순서가 뒤집힌다. */
export function AlertDialogActions({ stacked, children, ...props }: AlertDialogActionsProps): ReactElement {
  // 조건부로 빠진 단추(null, false)는 세지 않는다
  const count = Children.toArray(children).length
  return (
    <div {...props} data-tobi="alert-dialog-actions" data-stacked={(stacked ?? count !== 2) ? '' : undefined}>
      {children}
    </div>
  )
}

export type AlertDialogActionProps = ComponentProps<typeof Close> & {
  /** `default`는 강조 색 바탕, `cancel`은 굵게, `destructive`는 빨간 글자. 기본 `default`. */
  tone?: 'default' | 'cancel' | 'destructive'
}

/**
 * 답 하나. 누르면 닫히고, `value`가 `onOpenChange`의 `details.returnValue`로 간다.
 * `cancel`은 열릴 때 초점을 받는다: 어디에 두어도 가장 덜 위험한 답에서 시작한다.
 */
export function AlertDialogAction({ tone = 'default', ...props }: AlertDialogActionProps): ReactElement {
  return <Close data-autofocus={tone === 'cancel' ? '' : undefined} {...props} data-tobi="alert-dialog-action" data-tone={tone} />
}

export { AlertDialog, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger }
export type { AlertDialogProps } from './sdk/alert-dialog'
