import { Children, isValidElement, type ComponentProps, type KeyboardEvent, type ReactElement, type ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import { DIALOG_SCRIM } from '../dom/skins/dialog'
import { useGlass } from './use-glass'
import { Style } from './parts'
import { Dialog as ActionSheet, DialogBackdrop as Backdrop, DialogClose as Close, DialogContent as Content, DialogDescription as ActionSheetDescription, DialogTitle as ActionSheetTitle, DialogTrigger as ActionSheetTrigger } from './sdk/action-sheet'
import { mapChildren, Tokens } from './tokens'

const S = '[data-slot=dialog-content][data-tobi=action-sheet]'
const K = '[data-slot=dialog-backdrop][data-tobi=action-sheet]'
const G = '[data-tobi=action-sheet-group]'
const X = '[data-tobi=action-sheet-cancel-group]'
const R = ':is([data-tobi=action-sheet-action],[data-tobi=action-sheet-cancel])'
// iOS 동작 시트: 아래에서 올라오는 유리 묶음 하나(제목, 설명, 동작들)와 그 아래 따로 떨어진 Cancel.
// 줄 사이 선은 0.5px 그림자다 (강제 색상에서는 그림자가 사라지므로 테두리로 바꾼다)
const CSS = `${K}{position:fixed;inset:0;z-index:50;background:${DIALOG_SCRIM};transition:opacity .25s ease-out}${K}:is([data-starting-style],[data-ending-style]){opacity:0}${S}{box-sizing:border-box;position:fixed;inset:auto 0 0;z-index:50;display:flex;flex-direction:column;gap:8px;width:min(var(--action-sheet-width,440px),100%);height:auto;max-height:100dvh;margin:0 auto;padding:8px 8px calc(8px + env(safe-area-inset-bottom));overflow:auto;overscroll-behavior:contain;border:0;background:none;outline:none;color:var(--tobi-ink);transition:translate .42s cubic-bezier(.2,1,.3,1),opacity .2s ease-out}${S}:is([data-starting-style],[data-ending-style]){translate:0 100%;opacity:0}${G},${X}{display:flex;flex-direction:column;flex:none;overflow:hidden;border-radius:var(--action-sheet-radius,26px);--glass-tint:var(--action-sheet-tint,var(--tobi-panel));--glass-blur:16;--glass-bevel:16;--glass-depth:26;--glass-shadow:0 20px 50px -20px rgb(0 0 0/.5);background-color:var(--glass-tint);box-shadow:var(--glass-shadow)}${S} [data-slot=dialog-title],${S} [data-slot=dialog-description]{margin:0;padding:14px 18px;color:var(--tobi-soft);font-size:13px;line-height:1.4;text-align:center}${S} [data-slot=dialog-title]{font-weight:650}${S} [data-slot=dialog-title]+[data-slot=dialog-description]{margin-top:-10px}${R}{appearance:none;display:block;box-sizing:border-box;width:100%;min-height:56px;margin:0;padding:8px 18px;border:0;border-radius:0;background:none;font:inherit;font-size:18px;font-weight:450;line-height:1.25;color:var(--tobi-accent);text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color var(--tobi-dur-1,.15s)}${G}>*+[data-tobi=action-sheet-action]{box-shadow:inset 0 .5px color-mix(in srgb,var(--tobi-ink) 22%,transparent)}${R}:active{background-color:color-mix(in srgb,var(--tobi-ink) 10%,transparent)}${R}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:-4px;border-radius:20px}${R}[data-destructive]{color:var(--tobi-danger)}[data-tobi=action-sheet-cancel]{font-weight:650}${R}[aria-disabled=true]{opacity:.5;cursor:progress}@media (prefers-reduced-motion:reduce){${S}{transition:opacity .15s}${S}:is([data-starting-style],[data-ending-style]){translate:none}${R}{transition:none}}@media (prefers-reduced-transparency:reduce){${G},${X}{background-color:Canvas}}@media (forced-colors:active){${G},${X}{border:1px solid CanvasText}${G}>*+[data-tobi=action-sheet-action]{border-top:1px solid CanvasText}${R}:focus-visible{outline-color:Highlight}}`

export type ActionSheetContentProps = ComponentProps<typeof Content> & {
  /** 두 묶음(동작들, Cancel)의 유리 옵션. */
  glass?: Partial<GlassOptions>
}

/** 화살표, Home, End로 동작 사이를 옮긴다. 끝에서는 처음으로 돈다. */
function move(event: KeyboardEvent<HTMLDivElement>): void {
  const all = [...event.currentTarget.querySelectorAll<HTMLElement>('[data-tobi=action-sheet-action],[data-tobi=action-sheet-cancel]')]
  const at = all.indexOf(event.target as HTMLElement)
  const keys: Record<string, number> = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }
  const to = keys[event.key]
  if (at < 0 || to === undefined) return
  event.preventDefault()
  all[(to + all.length) % all.length]?.focus()
}

/**
 * 화면 아래에서 올라오는 동작 목록. 바로 아래 자식 가운데 `ActionSheetCancel`은 따로 떨어진 유리 단추가 되고, 나머지는 한 유리 묶음에 든다.
 * 동작(초점 가두기, Esc와 바깥 누르기로 닫기, 뒤 페이지 잠금, 초점 돌려주기)은 UI SDK의 Dialog.
 */
export function ActionSheetContent({ glass, children, onKeyDown, ...props }: ActionSheetContentProps): ReactElement {
  const group = useGlass<HTMLDivElement>(glass)
  const apart = useGlass<HTMLDivElement>(glass)
  const split = (nodes: ReactNode): ReactNode => {
    const all = Children.toArray(nodes)
    const cancel = all.filter((node) => isValidElement(node) && node.type === ActionSheetCancel)
    return (
      <>
        <div data-tobi="action-sheet-group" ref={group}>
          {all.filter((node) => !cancel.includes(node))}
        </div>
        {cancel.length > 0 && (
          <div data-tobi="action-sheet-cancel-group" ref={apart}>
            {cancel}
          </div>
        )}
      </>
    )
  }
  return (
    <>
      <Tokens />
      <Style name="action-sheet" css={CSS} />
      <Backdrop data-tobi="action-sheet" />
      <Content
        {...props}
        data-tobi="action-sheet"
        onKeyDown={(event) => {
          onKeyDown?.(event)
          if (!event.defaultPrevented) move(event)
        }}
      >
        {mapChildren(children, split)}
      </Content>
    </>
  )
}

export type ActionSheetActionProps = ComponentProps<typeof Close> & {
  /** 지우기처럼 되돌릴 수 없는 일: 빨간 글자. */
  destructive?: boolean
}

/** 동작 하나. 누르면 시트가 닫히고, `value`가 `onOpenChange`의 `details.returnValue`로 간다. */
export const ActionSheetAction = ({ destructive, ...props }: ActionSheetActionProps): ReactElement => (
  <Close {...props} data-tobi="action-sheet-action" data-destructive={destructive ? '' : undefined} />
)

/** 따로 떨어진 취소 단추. 열릴 때 초점을 받는다(되돌릴 수 없는 동작이 맨 위에 있어도 Enter 한 번에 실행되지 않게). 내용이 없으면 "Cancel". */
export function ActionSheetCancel({ children, ...props }: ComponentProps<typeof Close>): ReactElement {
  return (
    <Close value="cancel" data-autofocus="" {...props} data-tobi="action-sheet-cancel">
      {children ?? 'Cancel'}
    </Close>
  )
}

export { ActionSheet, ActionSheetDescription, ActionSheetTitle, ActionSheetTrigger }
export type { DialogProps as ActionSheetProps } from './sdk/action-sheet'
