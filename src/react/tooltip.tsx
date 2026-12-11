import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { POPUP_AWAY, POPUP_BOX } from '../dom/skins/popup'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Tooltip, TooltipArrow, TooltipContent as Content, TooltipTrigger } from './sdk/tooltip'
import { Tokens } from './tokens'

const P = '[data-slot=tooltip-content][data-tobi=tooltip]'
// 버튼 위에 잠깐 뜨는 작은 유리 쪽지: 팝업과 같은 유리, 더 작고 빠르게
const CSS = `${P}{${POPUP_BOX};padding:7px 12px;border-radius:12px;max-width:min(280px,calc(100vw - 16px));font-size:13px;font-weight:550;line-height:1.35;--glass-blur:12;--glass-bevel:8;--glass-depth:12;--glass-shadow:inset 0 0 0 1px var(--tobi-line),0 10px 30px -12px rgb(0 0 0/.45);transition:opacity .14s ease-out,scale .22s cubic-bezier(.2,1.35,.4,1)}${P}:is([data-starting-style],[data-ending-style]){${POPUP_AWAY}}${P}[data-instant]{transition:none}@media (prefers-reduced-motion:reduce){${P}{transition:opacity .1s}${P}:is([data-starting-style],[data-ending-style]){scale:1}}@media (forced-colors:active){${P}{border:1px solid CanvasText}}`

export type TooltipContentProps = ComponentProps<typeof Content> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
}

/**
 * 가리키거나 초점을 주면 뜨는 짧은 설명. 동작(지연, 초점과 가리키기, Esc, `aria-describedby`)은 UI SDK의 Tooltip,
 * 모양은 작은 유리 쪽지. 쪽지에는 글만 둔다: 누를 것이 있으면 Popover를 쓴다.
 */
export function TooltipContent({ glass, ref, sideOffset = 8, ...props }: TooltipContentProps): ReactElement {
  const local = useGlass<HTMLDivElement>(glass)
  const merged = useMergedRef(ref, local)
  return (
    <>
      <Tokens />
      <Style name="tooltip" css={CSS} />
      <Content sideOffset={sideOffset} {...props} data-tobi="tooltip" ref={merged} />
    </>
  )
}

export { Tooltip, TooltipArrow, TooltipTrigger }
