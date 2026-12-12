import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { POPUP_AWAY, POPUP_BOX } from '../dom/skins/popup'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { HoverCard, HoverCardContent as Content, HoverCardTrigger as Trigger } from './sdk/hover-card'
import { Tokens } from './tokens'

const P = '[data-slot=hover-card-content][data-tobi=hover-card]'
const T = '[data-tobi=hover-card-trigger]'
// 링크 위에 머물면 뜨는 미리보기 유리판: 팝오버와 같은 유리, 누를 것은 링크와 버튼 몇 개뿐
// 링크는 밑줄 친 강조색 글자, 키보드로 오면 강조색 링
const CSS = `${T}{color:var(--tobi-accent);font-weight:600;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;border-radius:4px}${T}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px}${P}{${POPUP_BOX};padding:16px;width:var(--hover-card-width,min(320px,calc(100vw - 24px)));display:grid;gap:8px;line-height:1.5;text-align:start}${P}:is([data-starting-style],[data-ending-style]){${POPUP_AWAY}}@media (prefers-reduced-motion:reduce){${P}{transition:opacity .15s}${P}:is([data-starting-style],[data-ending-style]){scale:1}}@media (prefers-reduced-transparency:reduce){${P}{background:Canvas}}@media (forced-colors:active){${P}{border:1px solid CanvasText}${T}:focus-visible{outline-color:Highlight}}`

/** 미리보기를 여는 링크. 누르면 링크를 따라가고, 가리키거나 키보드 초점이 머물면 카드가 열린다. */
export function HoverCardTrigger(props: ComponentProps<typeof Trigger>): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="hover-card" css={CSS} />
      <Trigger {...props} data-tobi="hover-card-trigger" />
    </>
  )
}

export type HoverCardContentProps = ComponentProps<typeof Content> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
}

/**
 * 링크가 가리키는 것의 미리보기 유리판. 동작(머무름 지연, 키보드 초점으로 열기, 링크에서 Tab으로 들어오기,
 * 초점이 떠나거나 Esc면 닫기, 자리 잡기)은 UI SDK의 HoverCard, 모양은 메뉴·팝오버와 같은 팝업 스킨.
 */
export function HoverCardContent({ glass, ref, sideOffset = 10, ...props }: HoverCardContentProps): ReactElement {
  const local = useGlass<HTMLDivElement>(glass)
  const merged = useMergedRef(ref, local)
  return (
    <>
      <Tokens />
      <Style name="hover-card" css={CSS} />
      <Content sideOffset={sideOffset} {...props} data-tobi="hover-card" ref={merged} />
    </>
  )
}

export { HoverCard }
