import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Tokens } from './tokens'

// 템플릿의 .card / .panel: 크게 둥근 유리판, 안쪽은 세로 격자
const CSS = `[data-tobi=card]{box-sizing:border-box;display:grid;gap:16px;align-content:start;min-width:0;padding:var(--card-padding,clamp(18px,3vw,28px));border-radius:var(--card-radius,32px);color:var(--tobi-ink);--glass-tint:var(--tobi-panel);--glass-blur:14;--glass-bevel:20;--glass-depth:30;--glass-shadow:inset 0 0 0 1px var(--tobi-line),0 18px 50px -24px rgb(0 0 0/.45)}[data-tobi=card-title]{margin:0;font-size:20px;font-weight:700;letter-spacing:-.01em;line-height:1.2}[data-tobi=card-description]{margin:0;color:var(--tobi-soft);font-size:15px;line-height:1.5}[data-tobi=card-footer]{display:flex;flex-wrap:wrap;align-items:center;gap:10px}`

export type CardProps = ComponentProps<'div'> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
}

/** 내용을 묶는 유리판. 동작이 없어 UI SDK를 쓰지 않는다. 제목·설명·바닥은 `CardTitle`, `CardDescription`, `CardFooter`. */
export function Card({ glass, ref, ...props }: CardProps): ReactElement {
  const local = useGlass<HTMLDivElement>(glass)
  const merged = useMergedRef(ref, local)
  return (
    <>
      <Tokens />
      <Style name="card" css={CSS} />
      <div {...props} data-tobi="card" ref={merged} />
    </>
  )
}

/** 카드 제목. 기본 `<h3>`. */
export const CardTitle = (props: ComponentProps<'h3'>): ReactElement => <h3 {...props} data-tobi="card-title" />

/** 카드 설명. */
export const CardDescription = (props: ComponentProps<'p'>): ReactElement => <p {...props} data-tobi="card-description" />

/** 카드 아래쪽의 버튼 줄. */
export const CardFooter = (props: ComponentProps<'div'>): ReactElement => <div {...props} data-tobi="card-footer" />
