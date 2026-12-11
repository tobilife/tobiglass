import { createContext, useContext, type ComponentProps, type ReactElement, type ReactNode } from 'react'

import { Style } from './parts'
import { Timeline as Root, TimelineConnector as Connector, TimelineDescription, TimelineItem as Item, TimelineMarker as Marker, TimelineTime, TimelineTitle } from './sdk/timeline'
import { mapChildren, Tokens } from './tokens'

const I = '[data-tobi=timeline] [data-slot=timeline-item]'
const M = '[data-tobi=timeline-marker]'
const C = '[data-tobi=timeline-connector]'
// 세로 목록: 글 시작 쪽 28px 칸에 점, 그 아래로 다음 점까지 잇는 선. 끝난 일은 채운 점(체크)과 채운 선,
// 지금 일은 굵은 고리와 옅은 테, 남은 일은 빈 고리. 색만으로 나누지 않는다: 모양이 다르다.
// 선은 마지막 항목 뒤에는 없다. 강제 색에서는 선과 점이 시스템 색으로 남는다
const CSS = `[data-tobi=timeline]{display:grid;min-width:0;margin:0;padding:0;list-style:none;color:var(--tobi-ink)}${I}{position:relative;display:grid;grid-template-columns:28px minmax(0,1fr);column-gap:12px;padding-block-end:20px;border-radius:10px;outline:none}${I}:last-child{padding-block-end:0}${I}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:4px}${M}{box-sizing:border-box;grid-column:1;grid-row:1;justify-self:center;display:grid;place-items:center;width:20px;height:20px;margin-block-start:1px;border:2px solid var(--tobi-edge);border-radius:50%;background:var(--tobi-well);color:var(--tobi-on-accent)}${M} svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}${M}:not([data-complete]) svg{display:none}${M}[data-complete]{border-color:var(--tobi-accent);background:var(--tobi-accent)}${M}[data-current]{border:6px solid var(--tobi-accent);background:var(--tobi-on-accent);box-shadow:0 0 0 4px color-mix(in srgb,var(--tobi-accent) 24%,transparent)}${C}{position:absolute;inset-block:25px 4px;inset-inline-start:13px;width:2px;border-radius:2px;background:var(--tobi-edge)}${C}[data-complete]{background:var(--tobi-accent)}${I}:last-child>${C}{display:none}[data-tobi=timeline-body]{grid-column:2;grid-row:1;display:grid;gap:2px;min-width:0}${I} [data-slot=timeline-title]{font-size:15px;font-weight:600;line-height:1.45}${I}[data-upcoming] [data-slot=timeline-title]{color:var(--tobi-soft)}${I} [data-slot=timeline-time]{font-size:13px;color:var(--tobi-soft);font-variant-numeric:tabular-nums}${I} [data-slot=timeline-description]{font-size:14px;line-height:1.5;color:var(--tobi-soft)}@media (prefers-reduced-transparency:reduce){${M}{background:Canvas}}@media (forced-colors:active){${M}{border-color:CanvasText;background:Canvas;forced-color-adjust:none}${M}:is([data-complete],[data-current]){border-color:Highlight}${M}[data-complete]{background:Highlight;color:HighlightText}${M}[data-current]{box-shadow:none}${C}{background:CanvasText;forced-color-adjust:none}${C}[data-complete]{background:Highlight}}`

const TICK = (
  <svg viewBox="0 0 24 24">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
)

// 뿌리가 `<ol>`이면 항목은 `<li>`. 피드(feed)나 직접 그린 뿌리(render)면 UI SDK의 기본 요소 그대로
const Listed = createContext(false)

export type TimelineProps = ComponentProps<typeof Root>

/**
 * 날짜가 있는 일들의 세로 목록(주문 내역, 활동, 진행 단계). 순서가 뜻이 있으니 `<ol>`로 그리고 항목은 `<li>`다.
 * 탭 자리는 하나: 지금 일(`status="current"`, `aria-current="step"`)이 먼저 받고, 위아래 화살표·Home·End로 오간다.
 * 동작(이름과 설명 잇기, 화살표, 피드)은 UI SDK의 Timeline. `aria-label`로 목록에 이름을 준다.
 */
export function Timeline({ feed, render, ...props }: TimelineProps): ReactElement {
  const listed = !feed && !render
  return (
    <>
      <Tokens />
      <Style name="timeline" css={CSS} />
      <Listed.Provider value={listed}>
        <Root {...props} feed={feed} render={listed ? <ol /> : render} data-tobi="timeline" />
      </Listed.Provider>
    </>
  )
}

export type TimelineItemProps = ComponentProps<typeof Item> & {
  /** 점 안에 그릴 것(아이콘). 기본은 끝난 일에만 보이는 체크. */
  marker?: ReactNode
}

/** 일 하나: 점, 다음 일까지 잇는 선, 그리고 안에 둔 `TimelineTitle`(이름), `TimelineTime`, `TimelineDescription`. */
export function TimelineItem({ marker, render, children, ...props }: TimelineItemProps): ReactElement {
  const listed = useContext(Listed)
  return (
    <Item {...props} render={render ?? (listed ? <li /> : undefined)}>
      {mapChildren(children, (node) => (
        <>
          <Marker data-tobi="timeline-marker">{marker ?? TICK}</Marker>
          <Connector data-tobi="timeline-connector" />
          <div data-tobi="timeline-body">{node}</div>
        </>
      ))}
    </Item>
  )
}

export { TimelineDescription, TimelineTime, TimelineTitle }
