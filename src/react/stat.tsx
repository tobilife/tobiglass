import type { ComponentProps, ReactElement } from 'react'

import { Style } from './parts'
import { Tokens } from './tokens'
import { SR_CSS } from './tones'

const CSS = `[data-tobi=stat]{display:grid;gap:2px;margin:0;min-width:0;color:var(--tobi-ink)}[data-tobi=stat] dd{margin:0}[data-tobi=stat-label]{color:var(--tobi-soft);font-size:13px;font-weight:600;letter-spacing:.01em}[data-tobi=stat-value]{font-size:30px;font-weight:700;letter-spacing:-.025em;line-height:1.15;font-variant-numeric:tabular-nums}[data-tobi=stat-delta]{--_c:var(--tobi-soft);display:inline-flex;align-items:center;gap:3px;justify-self:start;font-size:13px;font-weight:650;font-variant-numeric:tabular-nums;color:var(--_c)}[data-tobi=stat-delta][data-intent=positive]{--_c:var(--tobi-success)}[data-tobi=stat-delta][data-intent=negative]{--_c:var(--tobi-danger)}[data-tobi=stat-arrow]{width:12px;height:12px;flex:none}[data-tobi=stat-help]{color:var(--tobi-soft);font-size:13px}${SR_CSS}`

/** 이 묶음은 설명 목록(`<dl>`): 이름표가 용어, 값과 변화가 그 설명이다. */
export function Stat(props: ComponentProps<'dl'>): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="stat" css={CSS} />
      <dl {...props} data-tobi="stat" />
    </>
  )
}

/** 무엇의 수인가 (`<dt>`). */
export const StatLabel = (props: ComponentProps<'dt'>): ReactElement => <dt {...props} data-tobi="stat-label" />

/** 수 (`<dd>`). 자릿수가 맞춰진다. */
export const StatValue = (props: ComponentProps<'dd'>): ReactElement => <dd {...props} data-tobi="stat-value" />

export type StatDeltaProps = ComponentProps<'dd'> & {
  /** 어느 쪽으로 움직였나. */
  trend: 'up' | 'down' | 'flat'
  /** 그 움직임이 좋은가. 오르면 좋고 내리면 나쁜 것이 기본이다. 지연 시간처럼 반대면 준다. */
  intent?: 'positive' | 'negative' | 'neutral'
  /** 변화 앞에 읽는 말. 기본 "Up", "Down", "No change". */
  trendLabel?: string
}

const WORDS = { up: 'Up', down: 'Down', flat: 'No change' } as const
const INTENT = { up: 'positive', down: 'negative', flat: 'neutral' } as const
const ARROWS = { up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', flat: 'M5 12h14' } as const

/** 변화. 화살표는 숨기고 방향을 말로 읽는다 ("Up 8%"). 색은 좋은지 나쁜지를 따른다. */
export function StatDelta({ trend, intent = INTENT[trend], trendLabel = WORDS[trend], children, ...props }: StatDeltaProps): ReactElement {
  return (
    <dd {...props} data-tobi="stat-delta" data-trend={trend} data-intent={intent}>
      <svg data-tobi="stat-arrow" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <path d={ARROWS[trend]} />
      </svg>
      <span data-tobi="sr">{`${trendLabel} `}</span>
      {children}
    </dd>
  )
}

/** 덧붙이는 말 ("vs last week"). */
export const StatHelp = (props: ComponentProps<'dd'>): ReactElement => <dd {...props} data-tobi="stat-help" />
