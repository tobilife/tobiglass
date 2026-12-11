import { Children, type ComponentProps, type CSSProperties, type ReactElement } from 'react'

import { Style } from './parts'
import { Tokens } from './tokens'
import { SR_CSS } from './tones'

const G = '[data-tobi=avatar-group]'
// 얼굴이 시작 쪽부터 겹친다. 겹친 가장자리는 바탕색 고리로 나눈다 (--avatar-group-ring으로 바꾼다)
// 고리 규칙은 Avatar 자신의 box-shadow보다 세야 한다: 스타일이 들어가는 순서(묶음이 먼저)에 기대지 않게 속성을 겹쳐 쓴다
// 크기(--avatar-size)는 묶음에 걸고 얼굴과 셈 칩이 함께 물려받는다
const CSS = `${G}{display:inline-flex;align-items:center;isolation:isolate}${G}[data-size=sm]{--avatar-size:24px}${G}[data-size=md]{--avatar-size:32px}${G}[data-size=lg]{--avatar-size:44px}${G}[data-size=xl]{--avatar-size:64px}${G}${G}>*{box-shadow:0 0 0 2px var(--avatar-group-ring,light-dark(#fff,#1c1c1e)),inset 0 0 0 1px color-mix(in srgb,var(--tobi-ink) 8%,transparent)}${G}>*+*{margin-inline-start:calc(var(--avatar-size,32px)*-.28)}[data-tobi=avatar-group-more]{display:inline-grid;place-items:center;flex:none;box-sizing:border-box;min-width:var(--avatar-size,32px);height:var(--avatar-size,32px);padding:0 6px;border-radius:999px;font-size:calc(var(--avatar-size,32px)*.36);font-weight:650;font-variant-numeric:tabular-nums;color:var(--tobi-ink);background:light-dark(#e5e5ea,#3a3a3c)}${SR_CSS}@media (forced-colors:active){[data-tobi=avatar-group-more]{border:1px solid CanvasText}}`

export type AvatarGroupProps = ComponentProps<'div'> & {
  /** 이 사람들이 누구인지. 예: "Editors". */
  label: string
  /** 보일 수. 나머지는 "+N"으로 센다. */
  max?: number
  /** 실제 모두의 수. 앞의 몇 명만 넘길 때. */
  total?: number
  /** 셈을 읽는 말. 기본 "N more". */
  moreLabel?: (count: number) => string
  /** 얼굴과 셈 칩의 크기: 24, 32, 44, 64px (`sm`, `md`, `lg`, `xl`), 또는 픽셀 숫자. 크기를 따로 준 Avatar는 제 크기를 지킨다. */
  size?: 'sm' | 'md' | 'lg' | 'xl' | number
}

const more = (count: number): string => `${count} more`

/** 겹친 아바타와 나머지 수. 이름 있는 묶음(group)이고, "+9"는 "9 more"로 읽힌다. */
export function AvatarGroup({ label, max, total, moreLabel = more, size, style, children, ...props }: AvatarGroupProps): ReactElement {
  const all = Children.toArray(children)
  const shown = max == null ? all : all.slice(0, max)
  const rest = (total ?? all.length) - shown.length
  const custom = typeof size === 'number'
  const box = custom ? ({ '--avatar-size': `${size}px`, ...style } as CSSProperties) : style
  return (
    <>
      <Tokens />
      <Style name="avatar-group" css={CSS} />
      <div role="group" aria-label={label} {...props} style={box} data-tobi="avatar-group" data-size={custom ? undefined : size}>
        {shown}
        {rest > 0 && (
          <span data-tobi="avatar-group-more">
            <span aria-hidden="true">{`+${rest}`}</span>
            <span data-tobi="sr">{moreLabel(rest)}</span>
          </span>
        )}
      </div>
    </>
  )
}
