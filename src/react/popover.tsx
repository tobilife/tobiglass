import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { POPUP_AWAY, POPUP_BOX } from '../dom/skins/popup'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Popover, PopoverArrow, PopoverClose, PopoverContent as Content, PopoverDescription, PopoverTitle, PopoverTrigger } from './sdk/popover'
import { Tokens } from './tokens'

const P = '[data-slot=popover-content][data-tobi=popover]'
// 버튼 옆에 뜨는 작은 유리판: 제목, 설명, 칸과 버튼 몇 개
const CSS = `${P}{${POPUP_BOX};padding:18px;width:var(--popover-width,min(340px,calc(100vw - 24px)));display:grid;gap:10px;line-height:1.5}${P}:is([data-starting-style],[data-ending-style]){${POPUP_AWAY}}${P} [data-slot=popover-title]{margin:0;font-size:16px;font-weight:700;letter-spacing:-.01em}${P} [data-slot=popover-description]{margin:0;color:var(--tobi-soft)}@media (prefers-reduced-motion:reduce){${P}{transition:opacity .15s}${P}:is([data-starting-style],[data-ending-style]){scale:1}}@media (forced-colors:active){${P}{border:1px solid CanvasText}}`

export type PopoverContentProps = ComponentProps<typeof Content> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
}

/**
 * 버튼 옆의 유리판. 동작(자리 잡기, 초점, Esc와 바깥 누르기로 닫기, 초점 돌려주기)은 UI SDK의 Popover,
 * 모양은 메뉴·셀렉트와 같은 팝업 스킨.
 */
export function PopoverContent({ glass, ref, sideOffset = 10, ...props }: PopoverContentProps): ReactElement {
  const local = useGlass<HTMLDivElement>(glass)
  const merged = useMergedRef(ref, local)
  return (
    <>
      <Tokens />
      <Style name="popover" css={CSS} />
      <Content sideOffset={sideOffset} {...props} data-tobi="popover" ref={merged} />
    </>
  )
}

export { Popover, PopoverArrow, PopoverClose, PopoverDescription, PopoverTitle, PopoverTrigger }
