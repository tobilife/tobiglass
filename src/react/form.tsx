import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { Field, FieldControl, ValidityKey } from './sdk/form'

// 자리표시: 시험이 먼저 들어간다. 진짜 구현이 이 파일을 바꾼다 (모양도 동작도 아직 없다)

export type FormProps = ComponentProps<'form'>
export type FormFieldProps = Omit<ComponentProps<typeof Field>, 'children'> & {
  /** 칸의 보이는 이름. */
  label: ReactNode
  /** 칸 아래의 도움말. */
  description?: ReactNode
  /** 브라우저 검증의 문제마다 보일 문장. */
  messages?: Partial<Record<ValidityKey, ReactNode>>
  /** 내 코드가 정한 오류. */
  error?: ReactNode
  /** 칸. */
  children: ReactNode
}
export type FormControlProps = ComponentProps<typeof FieldControl>

export function Form({ children }: FormProps): ReactElement {
  return <div>{children}</div>
}

export function FormField({ label, children }: FormFieldProps): ReactElement {
  return (
    <div>
      <span>{label}</span>
      {children}
    </div>
  )
}

export function FormControl(_: FormControlProps): ReactElement {
  return <input />
}
