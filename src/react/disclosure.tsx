import type { ComponentProps, ReactElement } from 'react'

import { Style } from './parts'
import { Collapsible as Root, CollapsiblePanel as Panel, CollapsibleTrigger as Trigger } from './sdk/disclosure'
import { mapChildren, Tokens } from './tokens'

const T = '[data-tobi=disclosure-trigger]'
const P = '[data-tobi=disclosure-panel]'
const V = '[data-tobi=disclosure-chevron]'
// 펼침 단추 한 줄(앞에 꺾쇠, 44pt 높이)과 높이가 자라며 열리는 내용. 꺾쇠는 글 끝 쪽(›)을 보다가 열리면 아래로 돈다.
// 오른쪽에서 왼쪽 쓰기에서는 거울에 비친 듯 뒤집혀(‹) 반대로 돈다. 동작 줄이기에서는 돌지도 자라지도 않고 바로 바뀐다:
// 시작·끝 모습(높이 0)도 쓰지 않는다. 쓰면 전환 없이 한 프레임 동안 접힌 채 깜박인다
const CSS = `[data-tobi=disclosure]{min-width:0;color:var(--tobi-ink)}${T}{appearance:none;box-sizing:border-box;display:flex;align-items:center;gap:10px;width:100%;min-height:44px;margin:0;padding:10px 12px;border:0;border-radius:12px;background:none;font:inherit;font-size:16px;font-weight:600;color:inherit;text-align:start;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color var(--tobi-dur-1,.15s)}${T}:hover{background:color-mix(in srgb,var(--tobi-ink) 7%,transparent)}${T}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px}${T}[data-disabled]{opacity:.5;cursor:not-allowed}${V}{flex:none;display:grid;width:20px;height:20px;color:var(--tobi-soft);transition:rotate var(--tobi-dur-2,.25s) cubic-bezier(.3,1.3,.5,1)}${V} svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}${T}[aria-expanded=true] ${V}{rotate:90deg}${V}:dir(rtl){scale:-1 1}${T}[aria-expanded=true] ${V}:dir(rtl){rotate:-90deg}${P}{height:var(--collapsible-panel-height,auto);overflow:hidden;transition:height var(--tobi-dur-2,.3s) cubic-bezier(.3,1.1,.4,1)}${P}:is([data-starting-style],[data-ending-style]){height:0}[data-tobi=disclosure-body]{padding-block:4px 12px;padding-inline:42px 12px;color:var(--tobi-soft);font-size:15px;line-height:1.55}@media (prefers-reduced-motion:reduce){${T},${V},${P}{transition:none}${P}:is([data-starting-style],[data-ending-style]){height:var(--collapsible-panel-height,auto)}}@media (forced-colors:active){${T}:focus-visible{outline-color:Highlight}${V}{color:CanvasText}}`

const CHEVRON = (
  <span data-tobi="disclosure-chevron" aria-hidden="true">
    <svg viewBox="0 0 24 24">
      <path d="M9 6l6 6-6 6" />
    </svg>
  </span>
)

export type DisclosureProps = ComponentProps<typeof Root>

/**
 * 보이고 숨기는 한 단락. 단추(`DisclosureTrigger`)와 내용(`DisclosurePanel`)을 안에 둔다.
 * 동작(`aria-expanded`, `aria-controls`, Enter·Space, 열림 상태, 찾기로 열림)은 UI SDK의 Collapsible.
 */
export function Disclosure(props: DisclosureProps): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="disclosure" css={CSS} />
      <Root {...props} data-tobi="disclosure" />
    </>
  )
}

export type DisclosureTriggerProps = ComponentProps<typeof Trigger>

/** 여닫는 단추. 진짜 `<button>`이고, 글 앞에 도는 꺾쇠가 붙는다. 글이 단추의 이름이다. */
export function DisclosureTrigger({ children, ...props }: DisclosureTriggerProps): ReactElement {
  return (
    <Trigger {...props} data-tobi="disclosure-trigger">
      {mapChildren(children, (node) => (
        <>
          {CHEVRON}
          <span data-tobi="disclosure-label">{node}</span>
        </>
      ))}
    </Trigger>
  )
}

export type DisclosurePanelProps = ComponentProps<typeof Panel>

/** 내용. 높이가 자라며 열리고 줄며 닫힌다. 닫히면 페이지에서 빠진다 (`keepMounted`, `hiddenUntilFound`로 남긴다). */
export function DisclosurePanel({ children, ...props }: DisclosurePanelProps): ReactElement {
  return (
    <Panel {...props} data-tobi="disclosure-panel">
      {mapChildren(children, (node) => <div data-tobi="disclosure-body">{node}</div>)}
    </Panel>
  )
}
