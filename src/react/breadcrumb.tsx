import { useMemo, type ComponentProps, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Tokens } from './tokens'

const N = '[data-tobi=breadcrumb]'
const I = '[data-tobi=breadcrumb-item]'
// 링크는 위아래로 넓힌 ::after로 44px 높이를 누를 수 있다. 목록 역할은 명시한다 (WebKit은 list-style:none이면 버린다)
// 갈매기표는 그림(mask)이라 글자 방향에 따라 스스로 뒤집히지 않는다: RTL에서 우리가 뒤집는다
const CHEVRON = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='m9 5 7 7-7 7' fill='none' stroke='%23000' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/contain no-repeat`
const CSS = `${N}{color:var(--tobi-soft);font-size:14px;line-height:1.3}${N}[data-glass]{display:inline-block;padding:6px 14px;border-radius:999px;--glass-tint:var(--tobi-tint);--glass-bevel:10;--glass-depth:16;--glass-blur:8;--glass-shadow:inset 0 0 0 1px var(--tobi-line);background-color:var(--glass-tint);box-shadow:var(--glass-shadow)}[data-tobi=breadcrumb-list]{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:0;padding:0;list-style:none}${I}{display:inline-flex;align-items:center;gap:4px;min-width:0}${I}+${I}::before{content:"";flex:none;width:12px;height:12px;background:currentColor;opacity:.55;-webkit-mask:${CHEVRON};mask:${CHEVRON}}${I}:dir(rtl)::before{transform:scaleX(-1)}[data-tobi=breadcrumb-link]{position:relative;color:inherit;text-decoration:none;padding:2px 4px;margin:-2px -4px;border-radius:6px;transition:color .15s}[data-tobi=breadcrumb-link]::after{content:"";position:absolute;inset:calc(50% - 22px) 0}[data-tobi=breadcrumb-link]:hover{color:var(--tobi-ink);text-decoration:underline;text-underline-offset:3px}[data-tobi=breadcrumb-link]:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:1px}[data-tobi=breadcrumb-page]{color:var(--tobi-ink);font-weight:600}[data-tobi=breadcrumb-ellipsis]{letter-spacing:.05em}@media (prefers-reduced-motion:reduce){[data-tobi=breadcrumb-link]{transition:none}}@media (forced-colors:active){${I}+${I}::before{background:CanvasText}[data-tobi=breadcrumb-page]{color:CanvasText}}`

export type BreadcrumbProps = ComponentProps<'nav'> & {
  /** 영역 이름. 기본 "Breadcrumb". */
  label?: string
  /** 유리 알약 안에 그린다. 기본 꺼짐. */
  glass?: boolean | Partial<GlassOptions>
}

/** 이 페이지가 어디에 있는가: 순서 있는 목록을 담은 탐색 영역. 동작이 없어 UI SDK를 쓰지 않는다. */
export function Breadcrumb({ label = 'Breadcrumb', glass = false, children, ref, ...props }: BreadcrumbProps): ReactElement {
  const options = useMemo(() => (typeof glass === 'object' ? glass : {}), [glass])
  const local = useGlass<HTMLElement>(options)
  const merged = useMergedRef(ref, local)
  return (
    <>
      <Tokens />
      <Style name="breadcrumb" css={CSS} />
      <nav aria-label={label} {...props} data-tobi="breadcrumb" data-glass={glass ? '' : undefined} ref={glass ? merged : ref}>
        <ol role="list" data-tobi="breadcrumb-list">{children}</ol>
      </nav>
    </>
  )
}

/** 한 칸 (`<li>`). 둘째 칸부터 앞에 갈매기표가 붙는다. */
export const BreadcrumbItem = (props: ComponentProps<'li'>): ReactElement => <li {...props} data-tobi="breadcrumb-item" />

/** 위 페이지로 가는 링크. 라우터 링크는 그 링크에 `data-tobi="breadcrumb-link"`를 주면 같은 모양이 된다. */
export const BreadcrumbLink = (props: ComponentProps<'a'>): ReactElement => <a {...props} data-tobi="breadcrumb-link" />

/** 지금 페이지. 링크가 아니다 (`aria-current="page"`). */
export const BreadcrumbPage = (props: ComponentProps<'span'>): ReactElement => <span aria-current="page" {...props} data-tobi="breadcrumb-page" />

/** 줄인 페이지들. 읽을 때는 "More pages". */
export const BreadcrumbEllipsis = ({ label = 'More pages', ...props }: ComponentProps<'span'> & { label?: string }): ReactElement => (
  <span role="img" aria-label={label} {...props} data-tobi="breadcrumb-ellipsis">
    …
  </span>
)
