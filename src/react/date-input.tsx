import type { ComponentProps, ReactElement } from 'react'

import { Style } from './parts'
import { DateInput as Root } from './sdk/date-input'
import { Tokens } from './tokens'

const I = '[data-tobi=date-input]'
// 오목한 칸 하나에 칸 조각(월, 일, 연)이 나란히. 유리는 쓰지 않는다: 숫자를 읽기 쉬워야 한다.
// 초점 링은 칸 전체에, 지금 치는 조각은 강조색으로 칠한다. 칸 아무 데나 누르면 UI SDK가 가까운 조각에 초점을 준다
const CSS = `${I}{box-sizing:border-box;display:inline-flex;align-items:center;max-width:100%;min-height:46px;padding-inline:11px;border:1px solid var(--tobi-edge);border-radius:var(--field-radius,14px);background:var(--tobi-well);color:var(--tobi-ink);font-size:16px;line-height:1.4;font-variant-numeric:tabular-nums;cursor:text;transition:border-color var(--tobi-dur-1,.15s),box-shadow var(--tobi-dur-1,.15s)}${I}:has(input:focus-visible){border-color:var(--tobi-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--tobi-accent) 30%,transparent)}${I}[data-invalid]{border-color:var(--tobi-danger)}${I}[data-disabled]{opacity:.55;cursor:not-allowed}${I} input{box-sizing:content-box;width:2ch;margin:0;padding:10px 3px;border:0;border-radius:7px;background:none;font:inherit;color:inherit;text-align:center;caret-color:transparent;outline:none;transition:background-color var(--tobi-dur-1,.15s),color var(--tobi-dur-1,.15s)}${I} input[data-type=year]{width:4ch}${I} input[data-type=dayPeriod]{width:2.6ch}${I} input::placeholder{color:var(--tobi-soft);opacity:1}${I} input::selection{background:transparent}${I} input:focus-visible{background:var(--tobi-accent);color:var(--tobi-on-accent)}${I} input:focus-visible::placeholder{color:inherit}${I} input:disabled{cursor:not-allowed}${I} [data-type=literal]{color:var(--tobi-soft);white-space:pre}@media (prefers-reduced-motion:reduce){${I},${I} input{transition:none}}@media (prefers-reduced-transparency:reduce){${I}{background:Canvas}}@media (forced-colors:active){${I}{border-color:CanvasText}${I}:has(input:focus-visible){outline:2px solid Highlight;outline-offset:2px}${I} input:focus-visible{background:Highlight;color:HighlightText}}`

export type DateInputProps = ComponentProps<typeof Root>

/**
 * 조각으로 쳐서 넣는 날짜 칸. 동작(로캘 순서의 월·일·연, 숫자를 치면 다음 조각으로, 화살표 위아래·PageUp·PageDown·Home·End로
 * 바꾸고 좌우로 옮기기, 붙여넣기, `granularity`로 시각까지, min·max·고를 수 없는 날, 숨은 칸의 ISO 폼 값, `Field`와의 이음)은
 * UI SDK의 DateInput. 이름은 `aria-label`이나 `Field`로 뿌리(group)에 붙인다.
 */
export function DateInput(props: DateInputProps): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="date-input" css={CSS} />
      <Root {...props} data-tobi="date-input" />
    </>
  )
}
