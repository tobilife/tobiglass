import type { ComponentProps, ReactElement, ReactNode } from 'react'

import { Style } from './parts'
import { Tokens } from './tokens'
import { ScrollArea as Root, ScrollAreaContent, ScrollAreaCorner, ScrollAreaScrollbar, ScrollAreaThumb, ScrollAreaViewport } from './sdk/scroll-area'

const R = '[data-tobi=scroll-area]'
const V = '[data-tobi=scroll-area-viewport]'
const B = '[data-tobi=scroll-area-bar]'
const T = '[data-tobi=scroll-area-thumb]'
// 막대는 내용 위에 얹히는 가는 띠(12px, 손잡이 4px). 올라가거나 끌면 손잡이가 8px로 굵어진다.
// 손잡이의 길이와 자리는 UI SDK가 변수와 transform으로 매 프레임 쓴다: 길이와 transform에는 전환을 걸지 않고 굵기만 바꾼다.
// 진하기는 --_p 하나로: 투명도 줄이기에서는 같은 비율을 투명 대신 바탕색(Canvas)과 섞는다
const CSS = `${R}{box-sizing:border-box;overflow:hidden;border-radius:var(--scroll-area-radius,0);color:var(--tobi-ink)}${V}{box-sizing:border-box;width:100%;height:100%;max-height:inherit;border-radius:inherit}${V}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:-2px}${B}{box-sizing:border-box;display:flex;padding:2px;opacity:0;transition:opacity var(--tobi-dur-2,.3s)}${B}[data-visible]{opacity:1}${B}[data-orientation=vertical]{width:12px;flex-direction:column;align-items:flex-end}${B}[data-orientation=horizontal]{height:12px;align-items:flex-end}${B}:is(:hover,[data-dragging]){--_p:62%}${T}{flex:none;border-radius:999px;background:color-mix(in srgb,var(--tobi-ink) var(--_p,40%),transparent);transition:background-color var(--tobi-dur-1,.15s)}${B}[data-orientation=vertical] ${T}{width:4px;transition-property:width,background-color}${B}[data-orientation=horizontal] ${T}{height:4px;transition-property:height,background-color}${B}[data-orientation=vertical]:is(:hover,[data-dragging]) ${T}{width:8px}${B}[data-orientation=horizontal]:is(:hover,[data-dragging]) ${T}{height:8px}@media (prefers-reduced-motion:reduce){${T}{transition:none}}@media (prefers-reduced-transparency:reduce){${T}{background:color-mix(in srgb,var(--tobi-ink) var(--_p,40%),Canvas)}}@media (forced-colors:active){${T}{forced-color-adjust:none;background:CanvasText}}`

type RootProps = ComponentProps<typeof Root>

export type ScrollAreaProps = Omit<RootProps, 'children'> & {
  /** 스크롤되는 영역의 이름 (예: "Release notes"). 키보드로 닿는 영역이라 꼭 준다. */
  label: string
  /** 어느 쪽 막대를 그리나. 기본 `vertical`. */
  orientation?: 'vertical' | 'horizontal' | 'both'
  children?: ReactNode
}

/**
 * 가는 겉 막대를 얹은 스크롤 영역. 스크롤은 브라우저의 것 그대로(휠, 터치, 키보드, 찾기, 읽는 프로그램).
 * 동작(손잡이 크기와 끌기, 막대 보이기, 스크롤되고 초점 받을 것이 없을 때만 탭 자리)은 UI SDK의 ScrollArea.
 * 높이는 뿌리에 준다 (`style={{ height: 240 }}`나 `max-height`).
 */
export function ScrollArea({ label, orientation = 'vertical', children, ...props }: ScrollAreaProps): ReactElement {
  const y = orientation !== 'horizontal'
  const x = orientation !== 'vertical'
  return (
    <>
      <Tokens />
      <Style name="scroll-area" css={CSS} />
      <Root {...props} data-tobi="scroll-area">
        {/* 진짜 스크롤러가 이름 있는 영역이다: 탭으로 닿으면 무엇을 스크롤하는지 읽는다 */}
        <ScrollAreaViewport role="region" aria-label={label} data-tobi="scroll-area-viewport">
          <ScrollAreaContent data-tobi="scroll-area-content">{children}</ScrollAreaContent>
        </ScrollAreaViewport>
        {y && (
          <ScrollAreaScrollbar orientation="vertical" data-tobi="scroll-area-bar">
            <ScrollAreaThumb data-tobi="scroll-area-thumb" />
          </ScrollAreaScrollbar>
        )}
        {x && (
          <ScrollAreaScrollbar orientation="horizontal" data-tobi="scroll-area-bar">
            <ScrollAreaThumb data-tobi="scroll-area-thumb" />
          </ScrollAreaScrollbar>
        )}
        {x && y && <ScrollAreaCorner data-tobi="scroll-area-corner" />}
      </Root>
    </>
  )
}
