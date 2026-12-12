import { type ComponentProps, type ReactElement, type ReactNode, useEffect, useRef, useState } from 'react'

import { WELL_CSS } from '../dom/skins/well'
import { lightCss, Style, useMergedRef } from './parts'
import { Field, FieldControl, FieldDescription, FieldError, type FieldErrorState, FieldLabel, type ValidityKey } from './sdk/form'
import { Tokens } from './tokens'

const P = '[data-tobi=form-field]'
// 폼은 칸들을 세로로 넉넉히 띄우고, 칸 하나는 라벨, 칸, 설명, 오류를 촘촘히. 오류는 위험색에 굵게, 글로도 말한다.
// 강제 색에서는 색이 사라지므로 잘못된 칸의 테두리를 두껍게 한다
const CSS = `[data-tobi=form]{display:grid;gap:18px;min-width:0;color:var(--tobi-ink)}${P}{display:grid;gap:6px;min-width:0}${P} [data-slot=field-label]{font-size:14px;font-weight:600}${P} [data-slot=field-description]{margin:0;font-size:13px;color:var(--tobi-soft)}${P} [data-slot=field-error]{margin:0;font-size:13px;font-weight:600;color:var(--tobi-danger)}${P}[data-disabled]{opacity:.6}${lightCss(WELL_CSS, 'form-control')}@media (prefers-reduced-transparency:reduce){[data-tobi=form-control]{background:Canvas}}@media (forced-colors:active){[data-tobi=form-control][aria-invalid=true]{border-width:2px}${P} [data-slot=field-error]{color:CanvasText}}`

const styles = (
  <>
    <Tokens />
    <Style name="form" css={CSS} />
  </>
)

export type FormProps = ComponentProps<'form'>

/**
 * 진짜 `<form>`. 브라우저의 검증은 그대로 두고, 보내기에서 걸린 칸의 오류를 풍선 대신 칸 아래에 보인다
 * (FormField 안의 오류가 있으면 UI SDK의 Field가 풍선을 막고 첫 잘못된 칸으로 초점을 옮긴다).
 */
export function Form(props: FormProps): ReactElement {
  return (
    <>
      {styles}
      <form {...props} data-tobi="form" />
    </>
  )
}

export type FormFieldProps = Omit<ComponentProps<typeof Field>, 'children'> & {
  /** 칸의 보이는 이름. */
  label: ReactNode
  /** 칸 아래의 도움말. 칸의 설명(aria-describedby)이 된다. */
  description?: ReactNode
  /** 브라우저 검증의 문제마다 보일 문장. 적지 않은 문제에는 브라우저의 문장이 보인다. */
  messages?: Partial<Record<ValidityKey, ReactNode>>
  /** 내 코드가 정한 오류 (서버의 답 같은). 주면 칸은 곧바로 잘못으로 읽히고 이 문장이 보인다. */
  error?: ReactNode
  /** 칸: FormControl, 또는 tobiglass의 다른 입력 칸. */
  children: ReactNode
}

/**
 * 라벨, 칸, 설명, 오류를 한 줄로. 이음(`for`, `aria-labelledby`, `aria-describedby`, `aria-invalid`)과
 * 보내기 뒤에야 오류를 보이는 것, 다시 쓰기(reset)에 숨기는 것은 UI SDK의 Field.
 */
export function FormField({ label, description, messages, error, invalid, children, ref, ...props }: FormFieldProps): ReactElement {
  const root = useRef<HTMLDivElement>(null)
  const merged = useMergedRef(ref, root)
  const external = error != null && error !== false
  // 지금 걸린 문제에 적어 둔 문장이 있으면 그것, 없으면 브라우저의 문장.
  // 오류는 검증이 바뀔 때마다 다시 그려지므로 그때의 칸 상태를 읽는다
  const problem = (): ValidityKey | undefined => {
    const control = root.current?.querySelector<HTMLInputElement>('input,select,textarea')
    return messages && control ? (Object.keys(messages) as ValidityKey[]).find((k) => control.validity?.[k]) : undefined
  }
  // UI SDK는 브라우저의 문장이 바뀔 때만 오류를 다시 그린다. WebKit처럼 문제가 바뀌어도 문장이 같은 엔진에서는
  // 적어 둔 문장이 지난 문제의 것으로 남으므로, 칸이 바뀔 때마다 걸린 문제를 읽어 바뀌었으면 다시 그린다
  const [, setShown] = useState<ValidityKey | undefined>()
  const keys = messages ? Object.keys(messages).join() : ''
  useEffect(() => {
    const el = root.current
    if (!el || !keys) return
    const read = () => setShown(problem())
    for (const type of ['input', 'change', 'invalid']) el.addEventListener(type, read, true)
    return () => {
      for (const type of ['input', 'change', 'invalid']) el.removeEventListener(type, read, true)
    }
    // problem은 root와 messages만 읽는다: 문제 이름들이 바뀔 때만 다시 건다
  }, [keys])
  const pick = (state: FieldErrorState): ReactNode => {
    const key = problem()
    return key ? messages?.[key] : state.message
  }
  return (
    <>
      {styles}
      <Field {...props} ref={merged} invalid={external ? true : invalid} data-tobi="form-field">
        <FieldLabel>{label}</FieldLabel>
        {children}
        {description != null ? <FieldDescription>{description}</FieldDescription> : null}
        <FieldError>{external ? error : pick}</FieldError>
      </Field>
    </>
  )
}

export type FormControlProps = ComponentProps<typeof FieldControl>

/** FormField 안의 진짜 `<input>`, Input과 같은 오목한 우물. */
export function FormControl(props: FormControlProps): ReactElement {
  return (
    <>
      {styles}
      <FieldControl {...props} data-tobi="form-control" />
    </>
  )
}
