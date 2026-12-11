import type { ComponentProps, CSSProperties, ReactElement, ReactNode } from 'react'

import { Style } from './parts'
import { Progress as Root, ProgressLabel, ProgressValue, type ProgressValueState } from './sdk/progress-ring'
import { Tokens } from './tokens'

const R = '[data-tobi=progress-ring]'
const D = '[data-tobi=progress-ring-dial]'
const A = '[data-tobi=progress-ring-arc]'
// Progress 막대의 둥근 판: 홈 위에 강조색 호, 끝나면 초록. 길이를 모르면 짧은 호가 돈다.
// 동작 줄이기에서는 돌지 않고 옅은 고리 하나로 멈춘다
const CSS = `${R}{display:inline-grid;justify-items:center;gap:6px;color:var(--tobi-ink);font-size:14px}${D}{display:grid;width:var(--progress-ring-size,40px)}${D}>*{grid-area:1/1}${D} svg{display:block;width:100%;height:auto}${R} [data-slot=progress-value]{place-self:center;font-size:max(10px,calc(var(--progress-ring-size,40px)*.24));font-weight:650;line-height:1;font-variant-numeric:tabular-nums}${R} [data-slot=progress-label]{color:var(--tobi-soft);font-size:13px;font-weight:600;text-align:center}[data-tobi=progress-ring-track]{stroke:var(--tobi-edge)}${A}{stroke:var(--tobi-accent);transition:stroke-dasharray .3s cubic-bezier(.2,.7,.2,1),stroke .3s}${R}[data-complete] ${A}{stroke:var(--tobi-success)}${R}[data-indeterminate] ${A}{stroke-dasharray:28 100}${R}[data-indeterminate] svg{animation:tobi-ring .9s linear infinite}@keyframes tobi-ring{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){${A}{transition:none}${R}[data-indeterminate] svg{animation:none}${R}[data-indeterminate] ${A}{stroke-dasharray:none;opacity:.45}}@media (prefers-reduced-transparency:reduce){[data-tobi=progress-ring-track]{stroke:color-mix(in srgb,var(--tobi-ink) 22%,Canvas)}}@media (forced-colors:active){[data-tobi=progress-ring-track]{stroke:GrayText}${A},${R}[data-complete] ${A}{stroke:Highlight}}`

// 꼭대기에서 시작해 시계 방향으로 한 바퀴. pathLength가 100이라 대시 길이가 곧 퍼센트다.
// 오른쪽에서 왼쪽으로 읽는 페이지에서도 뒤집지 않는다: 시계처럼 어느 언어에서나 시계 방향으로 찬다
const RING = 'M50 8a42 42 0 1 1 0 84a42 42 0 1 1 0-84'

export type ProgressRingProps = Omit<ComponentProps<typeof Root>, 'children'> & {
  /** 고리 아래 보이는 이름. 없으면 `aria-label`로 이름을 준다. */
  label?: ReactNode
  /** 고리 지름(픽셀). 기본 40. */
  size?: number
  /** 가운데에 값("64%")을 쓴다. */
  showValue?: boolean
  /** 가운데 글자. 주면 값 대신 쓴다. 상태 함수도 된다. */
  children?: ReactNode | ((state: ProgressValueState) => ReactNode)
}

/** 크기 변수를 받은 style 앞에 둔다. style이 상태 함수여도 함수로 남긴다. */
function sized(size: number | undefined, style: ProgressRingProps['style']): ProgressRingProps['style'] {
  if (size == null) return style
  const own = { '--progress-ring-size': `${size}px` } as CSSProperties
  if (typeof style === 'function') {
    const fn = style
    return (state) => ({ ...own, ...fn(state) })
  }
  return { ...own, ...style }
}

/**
 * 둥근 진행 표시. 역할 progressbar와 값 읽기는 UI SDK Progress. `value={null}`이면 길이를 모르는 기다림.
 * 이름은 `label`(보이는 이름)이나 `aria-label`로 준다.
 */
export function ProgressRing({ label, size, showValue, style, children, ...props }: ProgressRingProps): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="progress-ring" css={CSS} />
      <Root {...props} style={sized(size, style)} data-tobi="progress-ring">
        {(state) => {
          const dash = state.percent == null ? null : Math.round(state.percent * 100) / 100
          return (
            <>
              <span data-tobi="progress-ring-dial">
                <svg viewBox="0 0 100 100" fill="none" strokeWidth="10" strokeLinecap="round" aria-hidden="true">
                  <path data-tobi="progress-ring-track" d={RING} />
                  {/* 길이를 모를 때는 CSS가 짧은 호를 정한다. 0이면 둥근 끝이 점으로 남지 않게 숨긴다 */}
                  <path data-tobi="progress-ring-arc" d={RING} pathLength={100} style={dash == null ? undefined : { strokeDasharray: `${dash} 100`, opacity: dash > 0 ? undefined : 0 }} />
                </svg>
                {(showValue || children != null) && <ProgressValue>{children}</ProgressValue>}
              </span>
              {label != null && <ProgressLabel>{label}</ProgressLabel>}
            </>
          )
        }}
      </Root>
    </>
  )
}
