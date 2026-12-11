import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { DIALOG_AWAY, DIALOG_BOX, DIALOG_MOVE, DIALOG_SCRIM } from '../dom/skins/dialog'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Dialog, DialogBackdrop, DialogClose, DialogContent as Content, DialogDescription, DialogTitle, DialogTrigger } from './sdk/dialog'
import { Tokens } from './tokens'

const D = '[data-tobi=dialog]'
const CSS = `[data-slot=dialog-backdrop]${D}{position:fixed;inset:0;z-index:50;background:${DIALOG_SCRIM};transition:opacity .22s ease-out}[data-slot=dialog-backdrop]${D}:is([data-starting-style],[data-ending-style]){opacity:0}[data-slot=dialog-content]${D}{${DIALOG_BOX};position:fixed;inset:0;z-index:50;height:fit-content;margin:auto;display:flex;flex-direction:column;gap:14px;outline:none;color:var(--tobi-ink);--glass-tint:var(--dialog-tint,var(--tobi-panel));transition:${DIALOG_MOVE}}[data-slot=dialog-content]${D}:is([data-starting-style],[data-ending-style]){${DIALOG_AWAY}}${D} [data-slot=dialog-title]{margin:0;font-size:20px;font-weight:700;letter-spacing:-.01em;line-height:1.25}${D} [data-slot=dialog-description]{margin:0;color:var(--tobi-soft);font-size:15px;line-height:1.55}[data-tobi=dialog-footer]{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:10px;margin-top:6px}@media (prefers-reduced-motion:reduce){[data-slot=dialog-backdrop]${D},[data-slot=dialog-content]${D}{transition:opacity .15s}[data-slot=dialog-content]${D}:is([data-starting-style],[data-ending-style]){scale:1;translate:0 0}}@media (forced-colors:active){[data-slot=dialog-content]${D}{border:1px solid CanvasText}}`

export type DialogContentProps = ComponentProps<typeof Content> & {
  /** 패널 유리 옵션. */
  glass?: Partial<GlassOptions>
}

/**
 * 모달의 유리 패널과 뒤를 가리는 막. 동작(초점 가두기, Esc, 바깥 누르기, 뒤 페이지 스크롤 잠금, 열고 닫힘의 애니메이션 시점)은 UI SDK의 Dialog,
 * 상자와 움직임은 `<tobi-dialog>`와 같은 스킨.
 */
export function DialogContent({ glass, ref, ...props }: DialogContentProps): ReactElement {
  const local = useGlass<HTMLDivElement>(glass)
  const merged = useMergedRef(ref, local)
  return (
    <>
      <Tokens />
      <Style name="dialog" css={CSS} />
      <DialogBackdrop data-tobi="dialog" />
      <Content {...props} data-tobi="dialog" ref={merged} />
    </>
  )
}

/** 패널 아래쪽 버튼 줄. 끝으로 붙는다. */
export const DialogFooter = (props: ComponentProps<'div'>): ReactElement => <div {...props} data-tobi="dialog-footer" />

export { Dialog, DialogClose, DialogDescription, DialogTitle, DialogTrigger }
