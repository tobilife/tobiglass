import type { ComponentProps, ReactElement } from 'react'

import { Style } from './parts'
import { NumberInput as Root, NumberInputControl as Control, NumberInputDecrement as Decrement, NumberInputIncrement as Increment } from './sdk/number-field'
import { Tokens } from './tokens'

const N = '[data-tobi=number-field]'
// 템플릿의 오목한 칸 하나에 −, 숫자, + 가 나란히. 유리는 쓰지 않는다: 숫자를 읽기 쉬워야 한다.
// 초점 링은 칸 전체에 그린다(안의 입력은 테두리가 없다). 단추는 44pt 정사각형
const CSS = `${N}{display:flex;align-items:stretch;box-sizing:border-box;width:var(--number-field-width,168px);max-width:100%;border:1px solid var(--tobi-edge);border-radius:var(--field-radius,14px);background:var(--tobi-well);color:var(--tobi-ink);transition:border-color var(--tobi-dur-1,.15s),box-shadow var(--tobi-dur-1,.15s)}${N}:has(input:focus-visible){border-color:var(--tobi-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--tobi-accent) 30%,transparent)}${N}:has(input[aria-invalid=true]){border-color:var(--tobi-danger)}${N}[data-disabled]{opacity:.55}${N} input{flex:1;width:100%;min-width:0;box-sizing:border-box;margin:0;padding:11px 2px;border:0;background:none;outline:none;font:inherit;font-size:16px;font-weight:600;line-height:1.4;color:inherit;text-align:center;font-variant-numeric:tabular-nums}${N} input::placeholder{color:var(--tobi-soft);font-weight:400;opacity:1}${N} button{appearance:none;flex:none;display:grid;place-items:center;width:44px;min-height:44px;margin:0;padding:0;border:0;border-radius:inherit;background:none;font:inherit;color:var(--tobi-soft);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color var(--tobi-dur-1,.15s),color var(--tobi-dur-1,.15s)}${N} button:hover:not(:disabled,[aria-disabled=true]){background:color-mix(in srgb,var(--tobi-ink) 8%,transparent);color:var(--tobi-ink)}${N} button:is(:disabled,[aria-disabled=true]){opacity:.4;cursor:not-allowed}${N} button svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}@media (prefers-reduced-motion:reduce){${N},${N} button{transition:none}}@media (prefers-reduced-transparency:reduce){${N}{background:Canvas}}@media (forced-colors:active){${N}{border-color:CanvasText}${N}:has(input:focus-visible){outline:2px solid Highlight;outline-offset:2px}${N} button{color:ButtonText}${N} button:is(:disabled,[aria-disabled=true]){color:GrayText}}`

type RootProps = ComponentProps<typeof Root>
type ControlProps = ComponentProps<typeof Control>

export type NumberFieldProps = Omit<RootProps, 'children'> &
  Pick<ControlProps, 'placeholder' | 'autoFocus' | 'aria-invalid'> & {
    /** + 단추의 이름. 기본 "Increase". */
    incrementLabel?: string
    /** − 단추의 이름. 기본 "Decrease". */
    decrementLabel?: string
  }

/**
 * 숫자 칸과 −/+ 단추. 동작(값, min·max·step, 화살표·Page Up/Down·Home/End, 누르고 있으면 반복, 폼 값, `Field`와의 이음)은
 * UI SDK의 NumberInput. 이름과 설명(`aria-*`)은 칸에 붙는다. 단추는 탭 순서에 없다: 같은 일을 화살표 키가 한다.
 */
export function NumberField({
  incrementLabel = 'Increase',
  decrementLabel = 'Decrease',
  'aria-label': label,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  placeholder,
  autoFocus,
  ...props
}: NumberFieldProps): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="number-field" css={CSS} />
      <Root {...props} data-tobi="number-field">
        <Decrement aria-label={decrementLabel} data-tobi="number-field-decrement">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 12h12" />
          </svg>
        </Decrement>
        <Control aria-label={label} aria-labelledby={labelledBy} aria-describedby={describedBy} aria-invalid={invalid} placeholder={placeholder} autoFocus={autoFocus} data-tobi="number-field-input" />
        <Increment aria-label={incrementLabel} data-tobi="number-field-increment">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 12h12M12 6v12" />
          </svg>
        </Increment>
      </Root>
    </>
  )
}
