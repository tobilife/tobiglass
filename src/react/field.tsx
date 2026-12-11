import type { ComponentProps, ReactElement } from 'react'

import { Style } from './parts'
import { Field as Root, FieldDescription, FieldError, FieldLabel } from './sdk/field'
import { Tokens } from './tokens'

const F = '[data-tobi=field]'
// 템플릿의 .field: 라벨, 칸, 설명이 세로로 촘촘히
const CSS = `${F}{display:grid;gap:6px;min-width:0;color:var(--tobi-ink)}${F} [data-slot=field-label]{font-size:13px;font-weight:600}${F} [data-slot=field-description]{margin:0;font-size:13px;color:var(--tobi-soft)}${F} [data-slot=field-error]{margin:0;font-size:13px;font-weight:600;color:var(--tobi-danger)}${F}[data-disabled]{opacity:.6}`

export type FieldProps = ComponentProps<typeof Root>

/**
 * 라벨, 입력 칸, 설명, 오류를 하나로 잇는다. 이음(`for`, `aria-describedby`, 검증)은 UI SDK의 Field.
 * 칸은 `tobiglass/react/input`의 `Input`이나 `tobiglass/react/textarea`의 `Textarea`.
 */
export function Field(props: FieldProps): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="field" css={CSS} />
      <Root {...props} data-tobi="field" />
    </>
  )
}

export { FieldDescription, FieldError, FieldLabel }
