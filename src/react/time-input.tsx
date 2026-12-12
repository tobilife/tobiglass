import type { ComponentProps, ReactElement } from 'react'

import { Style } from './parts'
import { TimeInput as Root } from './sdk/time-input'
import { Tokens } from './tokens'

const T = '[data-tobi=time-input]'
// 오목한 우물 하나에 시, 분(, 초), 오전/오후 칸이 나란히. 유리는 쓰지 않는다: 숫자를 읽기 쉬워야 한다.
// 칸 사이를 눌러도 가까운 칸으로 간다(UI SDK). 우물 전체가 누르는 자리라 높이는 46px, 초점 받은 칸은 강조색 띠와 외곽선
const CSS = `${T}{display:inline-flex;align-items:center;box-sizing:border-box;max-width:100%;min-height:46px;padding:0 10px;border:1px solid var(--tobi-edge);border-radius:var(--field-radius,14px);background:var(--tobi-well);color:var(--tobi-ink);font-size:16px;line-height:1.4;font-variant-numeric:tabular-nums;white-space:nowrap;cursor:text;transition:border-color var(--tobi-dur-1,.15s)}${T}:has(input:focus-visible){border-color:var(--tobi-accent)}${T}[data-invalid]{border-color:var(--tobi-danger)}${T}[data-disabled]{opacity:.55;cursor:not-allowed}${T} input{box-sizing:content-box;width:2ch;margin:0;padding:3px 4px;border:0;border-radius:8px;background:none;font:inherit;color:inherit;text-align:center;caret-color:transparent;outline:none;transition:background-color var(--tobi-dur-1,.15s)}${T} input[data-type=dayPeriod]{width:3.2ch;margin-inline-start:2px}${T} input::placeholder{color:var(--tobi-soft);opacity:1}${T} input:focus{background:color-mix(in srgb,var(--tobi-accent) 20%,transparent)}${T} input:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:0}${T} input:disabled{cursor:not-allowed}${T} [data-type=literal]{color:var(--tobi-soft);white-space:pre}@media (prefers-reduced-motion:reduce){${T},${T} input{transition:none}}@media (prefers-reduced-transparency:reduce){${T}{background:Canvas}}@media (forced-colors:active){${T}{border-color:CanvasText}${T} input:focus{background:none}${T} input:focus-visible{outline:2px solid Highlight}}`

export type TimeInputProps = ComponentProps<typeof Root>

/**
 * 시각을 칸으로 나눠 쳐 넣는 칸. 동작(숫자를 치면 다음 칸으로, 위아래 화살표, 좌우 화살표로 칸 옮기기(오른쪽에서 왼쪽 글에서는 반대),
 * 12·24시간제와 칸 이름은 `locale`이나 페이지 언어대로, min·max, 폼 값 `"14:30"`)은 UI SDK의 TimeInput.
 * 이름(`aria-label`)은 칸들을 묶는 group에 붙는다. 칸마다의 이름("hour", "minute")은 UI SDK가 단다.
 */
export function TimeInput(props: TimeInputProps): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="time-input" css={CSS} />
      <Root {...props} data-tobi="time-input" />
    </>
  )
}
