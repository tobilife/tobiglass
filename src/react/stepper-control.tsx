import { useState, type ComponentProps, type ReactElement } from 'react'

import { Style } from './parts'
import { NumberInput as Root, NumberInputControl as Control, NumberInputDecrement as Decrement, NumberInputIncrement as Increment, type NumberInputState } from './sdk/stepper-control'
import { Tokens } from './tokens'

const N = '[data-tobi=stepper-control]'
const SPIN = `${N} [role=spinbutton]`
// 오목한 알약 하나를 둘로 나눈 −|+ (애플의 스테퍼처럼 글자 칸이 없다). 반쪽마다 48×44.
// 초점은 알약 전체를 덮는 회전 단추(spinbutton)가 받는다: 단추를 누르는 포인터는 그 아래로 지나간다(pointer-events:none)
const CSS = `${N}{position:relative;display:inline-flex;vertical-align:middle;box-sizing:border-box;border:1px solid var(--tobi-edge);border-radius:999px;background:var(--tobi-well);color:var(--tobi-ink)}${N}[data-disabled]{opacity:.55}${N} button{appearance:none;position:relative;display:grid;place-items:center;width:48px;height:44px;margin:0;padding:0;border:0;border-radius:inherit;background:none;font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color var(--tobi-dur-1,.15s),opacity var(--tobi-dur-1,.15s)}${N} button:hover:not(:disabled,[aria-disabled=true]){background:color-mix(in srgb,var(--tobi-ink) 8%,transparent)}${N} button:active:not(:disabled,[aria-disabled=true]){background:color-mix(in srgb,var(--tobi-ink) 16%,transparent)}${N} button:is(:disabled,[aria-disabled=true]){opacity:.35;cursor:not-allowed}${N} [data-tobi=stepper-control-increment]::before{content:"";position:absolute;inset-inline-start:0;top:12px;bottom:12px;width:1px;background:var(--tobi-edge)}${N} button svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}${SPIN}{position:absolute;inset:-1px;border-radius:inherit;pointer-events:none;outline:none}${SPIN}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px}[data-tobi=sr]{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}@media (prefers-reduced-motion:reduce){${N} button{transition:none}}@media (prefers-reduced-transparency:reduce){${N}{background:Canvas}}@media (forced-colors:active){${N}{border-color:CanvasText}${N} button{color:ButtonText}${N} button:is(:disabled,[aria-disabled=true]){color:GrayText}${N} [data-tobi=stepper-control-increment]::before{background:CanvasText}${SPIN}:focus-visible{outline-color:Highlight}}`

type RootProps = ComponentProps<typeof Root>

export type StepperControlProps = Omit<RootProps, 'children' | 'format' | 'locale' | 'wheel' | 'smallStep' | 'controller'> & {
  /** + 단추의 이름. 기본 "Increase". */
  incrementLabel?: string
  /** − 단추의 이름. 기본 "Decrease". */
  decrementLabel?: string
  /** 화면 읽기 프로그램이 읽는 값, 예를 들어 `(n) => `${n} guests``. 기본은 숫자 그대로. */
  getValueLabel?: (value: number) => string
}

/**
 * 글자 칸 없는 −/+ 알약. 동작(min·max·step, 위·아래 화살표, Page Up/Down, Home/End, 누르고 있으면 반복, 폼 값)은
 * UI SDK의 NumberInput. 초점과 이름(`aria-label`)은 회전 단추(spinbutton) 하나가 받고, 단추는 탭 순서에 없다.
 * 단추로 바꾼 값은 보이지 않는 상태 알림으로도 읽힌다: 화면 읽기 프로그램으로 단추를 누를 때는 초점이 회전 단추에 없다.
 */
export function StepperControl({
  incrementLabel = 'Increase',
  decrementLabel = 'Decrease',
  getValueLabel,
  onValueChange,
  min,
  max,
  'aria-label': label,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  ...props
}: StepperControlProps): ReactElement {
  const [said, say] = useState('')
  const text = (value: number | null): string | undefined => (value === null ? undefined : getValueLabel?.(value))

  // UI SDK의 입력 칸 자리에 회전 단추를 그린다: 키 처리, 초점, 단추의 aria-controls가 모두 이 요소를 가리킨다.
  // 이름과 설명은 칸의 것을 그대로 받는다(`Field` 안이면 Field가 이어 준 것까지)
  const spin = (p: Record<string, any>, state: NumberInputState): ReactElement => (
    <span
      id={p.id}
      ref={p.ref}
      role="spinbutton"
      tabIndex={state.disabled ? -1 : 0}
      aria-label={p['aria-label']}
      aria-labelledby={p['aria-labelledby']}
      aria-describedby={p['aria-describedby']}
      aria-valuenow={state.value ?? undefined}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuetext={text(state.value)}
      aria-disabled={state.disabled || undefined}
      aria-readonly={state.readOnly || undefined}
      onKeyDown={p.onKeyDown}
      onKeyUp={p.onKeyUp}
      onBlur={p.onBlur}
      data-slot={p['data-slot']}
      data-tobi="stepper-control-value"
    />
  )

  return (
    <>
      <Tokens />
      <Style name="stepper-control" css={CSS} />
      <Root
        {...props}
        min={min}
        max={max}
        onValueChange={(value, details) => {
          onValueChange?.(value, details)
          if (!details.canceled && (details.reason === 'increment-press' || details.reason === 'decrement-press')) say(value === null ? '' : (text(value) ?? String(value)))
        }}
        data-tobi="stepper-control"
      >
        <Decrement aria-label={decrementLabel} data-tobi="stepper-control-decrement">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 12h12" />
          </svg>
        </Decrement>
        <Control aria-label={label} aria-labelledby={labelledBy} aria-describedby={describedBy} render={spin} />
        <Increment aria-label={incrementLabel} data-tobi="stepper-control-increment">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 12h12M12 6v12" />
          </svg>
        </Increment>
        <span role="status" data-tobi="sr">
          {said}
        </span>
      </Root>
    </>
  )
}
