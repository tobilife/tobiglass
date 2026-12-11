import { useMemo, type ComponentProps, type CSSProperties, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Tokens } from './tokens'
import { Avatar as Root, AvatarFallback, AvatarImage } from './sdk/avatar'

const A = '[data-tobi=avatar]'
// 사진과 머리글자가 같은 칸(1/1)에 겹친다. 사진이 뜨기 전까지 UI SDK가 사진을 1px로 숨긴다
const CSS = `${A}{--_s:var(--avatar-size,32px);position:relative;display:inline-grid;place-items:center;flex:none;box-sizing:border-box;width:var(--_s);height:var(--_s);border-radius:50%;overflow:hidden;vertical-align:middle;font-size:calc(var(--_s)*.4);font-weight:600;line-height:1;letter-spacing:-.01em;color:var(--tobi-ink);background-color:color-mix(in srgb,var(--tobi-ink) 11%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tobi-ink) 8%,transparent);user-select:none;--glass-tint:var(--tobi-tint);--glass-bevel:8;--glass-depth:14;--glass-blur:6;--glass-shadow:inset 0 0 0 1px var(--tobi-line)}${A}[data-size=sm]{--avatar-size:24px}${A}[data-size=md]{--avatar-size:32px}${A}[data-size=lg]{--avatar-size:44px}${A}[data-size=xl]{--avatar-size:64px}${A}[data-tobiglass]{background-color:var(--glass-tint)}${A}[data-shape=square]{border-radius:calc(var(--_s)*.24)}${A}>*{grid-area:1/1}${A} img{width:100%;height:100%;object-fit:cover}@media (forced-colors:active){${A}{border:1px solid CanvasText}}`

export type AvatarProps = ComponentProps<typeof Root> & {
  /** 24, 32, 44, 64px (`sm`, `md`, `lg`, `xl`), 또는 픽셀 숫자. 주지 않으면 둘레의 `--avatar-size`(AvatarGroup의 `size`)를 따르고, 그것도 없으면 32px. */
  size?: 'sm' | 'md' | 'lg' | 'xl' | number
  /** 기본 원. 팀이나 앱은 `square`. */
  shape?: 'circle' | 'square'
  /** 유리로 그린다. 기본 꺼짐. */
  glass?: boolean | Partial<GlassOptions>
}

/**
 * 사람의 사진. 불러오는 동안이나 실패하면 머리글자(`AvatarFallback`)를 보인다.
 * 불러오기 상태(`data-loading-status`)와 사진 숨기기는 UI SDK의 Avatar.
 */
export function Avatar({ size, shape = 'circle', glass = false, style, ref, ...props }: AvatarProps): ReactElement {
  const options = useMemo(() => (typeof glass === 'object' ? glass : {}), [glass])
  const local = useGlass<HTMLSpanElement>(options)
  const merged = useMergedRef(ref as never, local)
  const custom = typeof size === 'number'
  // UI SDK의 style은 상태를 받는 함수일 수도 있다
  const own = custom ? ({ '--avatar-size': `${size}px` } as CSSProperties) : undefined
  const box = !own ? style : typeof style === 'function' ? (state: Parameters<typeof style>[0]) => ({ ...own, ...style(state) }) : { ...own, ...style }
  return (
    <>
      <Tokens />
      <Style name="avatar" css={CSS} />
      <Root {...props} data-tobi="avatar" data-size={custom ? undefined : size} data-shape={shape} style={box} ref={(glass ? merged : ref) as never} />
    </>
  )
}

export { AvatarFallback, AvatarImage }
