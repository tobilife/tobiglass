import { Fragment, type ComponentProps, type ReactElement } from 'react'

import { Style } from './parts'
import { OTPInput as Root, OTPInputGroup as Group, OTPInputSeparator as Separator, OTPInputSlot as Slot } from './sdk/otp-input'
import { Tokens } from './tokens'

const O = '[data-tobi=otp-input]'
const S = '[data-tobi=otp-input-slot]'
// 글자마다 오목한 칸 하나. 진짜 입력은 UI SDK가 칸들 위에 투명하게 덮는다: 초점 링은 그 입력(칸 줄 전체)에,
// 지금 칠 칸은 강조색 테두리로. UI SDK가 입력에 인라인으로 outline:none을 주므로 링은 !important로 이긴다
const CSS = `${O}{display:inline-flex;align-items:center;gap:8px;max-width:100%;color:var(--tobi-ink)}${O}[data-disabled]{opacity:.55}${O} input:focus-visible{outline:2px solid var(--tobi-accent)!important;outline-offset:6px;border-radius:16px}[data-tobi=otp-input-group]{display:flex;gap:8px}[data-tobi=otp-input-separator]{flex:none;width:12px;border-top:2px solid var(--tobi-soft);border-radius:1px}${S}{display:grid;place-items:center;box-sizing:border-box;width:var(--otp-slot-width,44px);height:52px;border:1px solid var(--tobi-edge);border-radius:12px;background:var(--tobi-well);font-size:22px;font-weight:600;line-height:1;font-variant-numeric:tabular-nums;transition:border-color var(--tobi-dur-1,.15s),box-shadow var(--tobi-dur-1,.15s)}${S}[data-active]{border-color:var(--tobi-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--tobi-accent) 30%,transparent)}${O}:has(input[aria-invalid=true]) ${S}{border-color:var(--tobi-danger)}[data-tobi=otp-input-caret]{width:0;height:26px;border-inline-start:2px solid currentColor;animation:tobi-otp-caret 1.1s steps(1) infinite}@keyframes tobi-otp-caret{50%{opacity:0}}@media (prefers-reduced-motion:reduce){${S}{transition:none}[data-tobi=otp-input-caret]{animation:none}}@media (prefers-reduced-transparency:reduce){${S}{background:Canvas}}@media (forced-colors:active){${S}{border-color:CanvasText}${S}[data-active]{outline:2px solid Highlight}${O} input:focus-visible{outline-color:Highlight!important}}`

type RootProps = ComponentProps<typeof Root>

export type OTPInputProps = Omit<RootProps, 'children'> & {
  /** 칸 묶음의 크기들, 예: `[3, 3]`. 묶음 사이에 줄표를 그린다. 주면 칸 수(`maxLength`)는 그 합이다. */
  groups?: readonly number[]
}

/**
 * 일회용 코드 칸. 진짜 입력 하나가 코드를 받는다: 붙여 넣으면 모든 칸이 차고, `autocomplete="one-time-code"`로 문자 속 코드를
 * 채울 수 있고, 폼에는 `name`으로 코드 하나가 간다. 동작(화살표·Home/End로 칸 옮기기, Backspace, 거르기)은 UI SDK의 OTPInput.
 * 이름(`aria-label`)과 `id`, `aria-*`는 그 입력에 붙는다.
 */
export function OTPInput({ groups, maxLength = 6, ...props }: OTPInputProps): ReactElement {
  const sizes = groups?.map(Math.floor).filter((size) => size > 0) ?? []
  if (!sizes.length) sizes.push(maxLength)
  let index = 0
  return (
    <>
      <Tokens />
      <Style name="otp-input" css={CSS} />
      <Root {...props} maxLength={sizes.reduce((sum, size) => sum + size, 0)} data-tobi="otp-input">
        {sizes.map((size, group) => (
          <Fragment key={group}>
            {group > 0 && <Separator data-tobi="otp-input-separator" />}
            <Group data-tobi="otp-input-group">
              {Array.from({ length: size }, () => {
                const at = index++
                // 빈 칸에 초점이 있으면 깜박이는 커서를 그린다
                return (
                  <Slot key={at} index={at} data-tobi="otp-input-slot">
                    {(slot) => slot.char ?? (slot.hasFakeCaret ? <span data-tobi="otp-input-caret" /> : null)}
                  </Slot>
                )
              })}
            </Group>
          </Fragment>
        ))}
      </Root>
    </>
  )
}
