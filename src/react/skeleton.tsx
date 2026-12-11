import type { ComponentProps, CSSProperties, ReactElement } from 'react'

import { Style } from './parts'
import { Tokens } from './tokens'
import { SR_CSS } from './tones'

const S = '[data-tobi=skeleton]'
// 빛줄기가 왼쪽에서 오른쪽으로 지나간다. 동작 줄이기에서는 멈춘 옅은 판만 남는다
const CSS = `${S}{display:block;flex:none;box-sizing:border-box;width:100%;height:1em;border-radius:8px;background:color-mix(in srgb,var(--tobi-ink) 9%,transparent) linear-gradient(90deg,transparent 30%,color-mix(in srgb,var(--tobi-ink) 7%,transparent) 50%,transparent 70%) 0 0/300% 100% no-repeat;animation:tobi-shimmer 1.6s ease-in-out infinite}${S}[data-shape=circle]{border-radius:50%}:dir(rtl)${S}{animation-direction:reverse}@keyframes tobi-shimmer{from{background-position:100% 0}to{background-position:0 0}}[data-tobi=skeleton-text]{display:grid;gap:.55em;width:100%}[data-tobi=skeleton-text]>${S}:last-child:not(:first-child){width:62%}[data-tobi=skeleton-group]{display:grid;gap:12px}${SR_CSS}@media (prefers-reduced-motion:reduce){${S}{animation:none}}@media (forced-colors:active){${S}{border:1px solid GrayText;background:none}}`

type Size = number | string

export type SkeletonProps = ComponentProps<'span'> & {
  /** 너비. 숫자는 픽셀. 기본 100%. */
  width?: Size
  /** 높이. 숫자는 픽셀. 기본 1em, 원은 너비와 같다. */
  height?: Size
  /** 모서리. */
  radius?: Size
  /** 원 (아바타 자리). */
  circle?: boolean
}

/** 불러오는 동안 내용 자리를 지키는 모양 하나. 읽는 프로그램에는 숨긴다: 알리는 것은 `SkeletonGroup`. */
export function Skeleton({ width, height, radius, circle = false, style, ...props }: SkeletonProps): ReactElement {
  const box: CSSProperties = { width, height: height ?? (circle ? width : undefined), borderRadius: radius, ...style }
  return (
    <>
      <Tokens />
      <Style name="skeleton" css={CSS} />
      <span aria-hidden="true" {...props} data-tobi="skeleton" data-shape={circle ? 'circle' : undefined} style={box} />
    </>
  )
}

/** 글 몇 줄. 마지막 줄은 짧다. */
export function SkeletonText({ lines = 3, ...props }: ComponentProps<'span'> & { lines?: number }): ReactElement {
  return (
    <span aria-hidden="true" {...props} data-tobi="skeleton-text">
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} />
      ))}
    </span>
  )
}

/**
 * 뼈대 묶음: 불러오는 중임을 한 번만 알린다 (`status`).
 * aria-busy는 걸지 않는다: 상태 영역에 걸면 읽기 프로그램이 그 알림을 미룬다.
 * 다 불러온 뒤의 알림은 쓰는 쪽이 한다.
 */
export function SkeletonGroup({ label = 'Loading', children, ...props }: ComponentProps<'div'> & { label?: string }): ReactElement {
  return (
    <>
      <Style name="skeleton" css={CSS} />
      <div role="status" {...props} data-tobi="skeleton-group">
        <span data-tobi="sr">{label}</span>
        {children}
      </div>
    </>
  )
}
