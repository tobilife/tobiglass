import type { ComponentProps, ReactElement } from 'react'

import { Style } from './parts'
import { Tokens } from './tokens'
import { Resizable as Root, ResizableHandle, ResizablePanel } from './sdk/split-view'

const R = '[data-tobi=split-view]'
const H = '[data-tobi=split-view-handle]'
// 손잡이는 44px 띠(마우스에서는 12px: 옆 판의 스크롤 막대를 덮지 않게)지만 음수 여백으로 자리는 1px만 차지한다: 가는 선(::before)과 가운데 알약(::after)만 보인다.
// UI SDK는 손잡이의 사각형으로 누름을 찾으므로 띠 어디를 잡아도 끌린다. 색은 --_l(선)과 --_g(알약) 둘로 바꾼다
const CSS = `${R}{box-sizing:border-box;width:100%;border:1px solid var(--tobi-edge);border-radius:var(--split-view-radius,16px);overflow:hidden;color:var(--tobi-ink)}[data-tobi=split-view-panel]{box-sizing:border-box;overflow:hidden}${H}{--_l:var(--tobi-edge);--_g:var(--tobi-soft);position:relative;z-index:1;display:grid;place-items:center;border-radius:999px;-webkit-tap-highlight-color:transparent}${H}[data-orientation=horizontal]{width:44px;margin-inline:-21.5px;cursor:col-resize}${H}[data-orientation=vertical]{height:44px;margin-block:-21.5px;cursor:row-resize}${H}::before{content:"";position:absolute;background:var(--_l);transition:background-color var(--tobi-dur-1,.15s)}${H}[data-orientation=horizontal]::before{inset-block:0;inset-inline-start:calc(50% - .5px);width:1px}${H}[data-orientation=vertical]::before{inset-inline:0;top:calc(50% - .5px);height:1px}${H}::after{content:"";position:relative;width:4px;height:32px;border-radius:999px;background:var(--_g);transition:background-color var(--tobi-dur-1,.15s),scale var(--tobi-dur-1,.15s)}${H}[data-orientation=vertical]::after{width:32px;height:4px}${H}:is([data-hovering],[data-dragging],:focus-visible){--_l:var(--tobi-accent);--_g:var(--tobi-accent)}${H}:is([data-hovering],[data-dragging])::after{scale:1.25}${H}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:-20px}${H}[data-disabled]{cursor:default}${H}[data-disabled]::after{opacity:.4}@media (pointer:fine){${H}[data-orientation=horizontal]{width:12px;margin-inline:-5.5px}${H}[data-orientation=vertical]{height:12px;margin-block:-5.5px}${H}:focus-visible{outline-offset:-2px}}@media (prefers-reduced-motion:reduce){${H}::before,${H}::after{transition:none}${H}::after{scale:none!important}}@media (forced-colors:active){${H}::before,${H}::after{forced-color-adjust:none}${H}{--_l:CanvasText;--_g:CanvasText}${H}:is([data-hovering],[data-dragging],:focus-visible){--_l:Highlight;--_g:Highlight}${H}:focus-visible{outline-color:Highlight}}`

export type SplitViewProps = ComponentProps<typeof Root>

/**
 * 끌어서 나누는 창: 판(SplitViewPanel) 사이에 손잡이(SplitViewHandle). 가로(나란히)나 세로(위아래).
 * 동작(끌기, 화살표·Shift·Home·End·Enter, aria-valuenow, 최소·최대, 접기, RTL, 저장)은 UI SDK의 Resizable.
 * 높이는 뿌리에 준다.
 */
export function SplitView(props: SplitViewProps): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="split-view" css={CSS} />
      <Root {...props} data-tobi="split-view" />
    </>
  )
}

export type SplitViewPanelProps = ComponentProps<typeof ResizablePanel>

/** 판 하나. `defaultSize`(백분율이나 "240px"), `minSize`, `maxSize`, `collapsible`. 넘치는 내용은 ScrollArea에 담는다. */
export const SplitViewPanel = (props: SplitViewPanelProps): ReactElement => <ResizablePanel {...props} data-tobi="split-view-panel" />

export type SplitViewHandleProps = Omit<ComponentProps<typeof ResizableHandle>, 'children'> & {
  /** 손잡이 이름. 무엇을 넓히는지 말한다 (예: "Resize sidebar"). 기본 "Resize". */
  label?: string
}

/** 두 판 사이의 손잡이: 초점 받는 구분선(separator). 끌거나 화살표로 옮긴다. */
export function SplitViewHandle({ label = 'Resize', ...props }: SplitViewHandleProps): ReactElement {
  return <ResizableHandle aria-label={label} {...props} data-tobi="split-view-handle" />
}
