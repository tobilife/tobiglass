import type { ComponentProps, CSSProperties, ReactElement } from 'react'

import { Style } from './parts'

const S = '[data-tobi=spinner]'
// 살 여덟 개가 한 칸씩(45도) 돈다. 동작 줄이기에서는 돌지 않고 숨 쉬듯 옅어졌다 짙어진다
const CSS = `${S}{display:inline-block;flex:none;width:var(--spinner-size,20px);height:var(--spinner-size,20px);color:inherit;vertical-align:middle}${S} svg{display:block;width:100%;height:100%;animation:tobi-spin .8s steps(8) infinite}@keyframes tobi-spin{to{transform:rotate(360deg)}}@keyframes tobi-breathe{50%{opacity:.35}}@media (prefers-reduced-motion:reduce){${S} svg{animation:none}${S}{animation:tobi-breathe 1.6s ease-in-out infinite}}`

export type SpinnerProps = Omit<ComponentProps<'span'>, 'children'> & {
  /** 읽는 이름. 기본 "Loading". 무엇을 하는지 말하는 단추 안에서는 `false`로 숨긴다. */
  label?: string | false
  /** 픽셀. 기본 20. 글자색을 따른다. */
  size?: number
}
// 시계 방향으로 돈다: 가장 밝은 살(315°)이 앞서고, 흐려지는 살이 반시계 쪽으로 뒤따른다

const SPOKES = Array.from({ length: 8 }, (_, i) => (
  <line key={i} x1="12" y1="2.5" x2="12" y2="6.5" transform={`rotate(${i * 45} 12 12)`} strokeOpacity={1 - (7 - i) * 0.11} />
))

/** 여덟 살 활동 표시. 길이를 모르는 기다림의 진행 막대(값 없음). */
export function Spinner({ label = 'Loading', size, style, ...props }: SpinnerProps): ReactElement {
  const a11y = label === false ? { 'aria-hidden': true as const } : { role: 'progressbar', 'aria-label': label }
  const box = size == null ? style : ({ '--spinner-size': `${size}px`, ...style } as CSSProperties)
  return (
    <>
      <Style name="spinner" css={CSS} />
      <span {...a11y} {...props} data-tobi="spinner" style={box}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          {SPOKES}
        </svg>
      </span>
    </>
  )
}
