import type { ComponentProps, ReactElement } from 'react'

import type { PasswordInput as Root, PasswordInputControl as Control } from './sdk/password-input'

// 시험을 먼저 쓰려고 둔 자리표시: 타입은 진짜와 같고, 그리는 것은 일부러 틀리다. 구현이 이 파일을 바꾼다

type RootProps = ComponentProps<typeof Root>
type ControlProps = ComponentProps<typeof Control>

export type PasswordInputProps = Omit<RootProps, 'children' | 'onBlur' | 'onFocus'> &
  Pick<ControlProps, 'placeholder' | 'autoFocus' | 'minLength' | 'maxLength' | 'aria-invalid' | 'onBlur' | 'onFocus'> & {
    /** 보이기 단추의 이름. 하는 일로 짓고 그대로 둔다: 보이는지는 `aria-pressed`가 말한다. 기본 "Show password". */
    toggleLabel?: string
  }

export function PasswordInput(_props: PasswordInputProps): ReactElement {
  return <div data-stub="password-input" />
}
