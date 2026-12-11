import type { ComponentProps, ReactElement } from 'react'

import { Style } from './parts'
import { PasswordInput as Root, PasswordInputControl as Control, PasswordInputToggle as Toggle } from './sdk/password-input'
import { Tokens } from './tokens'

const P = '[data-tobi=password-input]'
// 오목한 칸 하나에 비밀번호와 끝쪽 눈 단추. 유리는 쓰지 않는다. 초점 링은 칸 전체에, 단추는 제 링을 따로 그린다.
// 눈 아이콘 둘을 다 그려 두고 UI SDK가 단추에 다는 data-visible로 하나만 보인다: 서버 렌더와 수화가 같다
const CSS = `${P}{display:flex;align-items:stretch;box-sizing:border-box;width:100%;min-width:0;border:1px solid var(--tobi-edge);border-radius:var(--field-radius,14px);background:var(--tobi-well);color:var(--tobi-ink);cursor:text;transition:border-color var(--tobi-dur-1,.15s),box-shadow var(--tobi-dur-1,.15s)}${P}:has(input:focus-visible){border-color:var(--tobi-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--tobi-accent) 30%,transparent)}${P}:has(input[aria-invalid=true]){border-color:var(--tobi-danger)}${P}[data-disabled]{opacity:.55;cursor:not-allowed}${P} input{flex:1;width:100%;min-width:0;box-sizing:border-box;margin:0;padding:11px 4px;padding-inline-start:14px;border:0;background:none;outline:none;font:inherit;font-size:16px;font-weight:400;line-height:1.4;color:inherit}${P} input::placeholder{color:var(--tobi-soft);opacity:1}${P} input::-ms-reveal{display:none}${P} button{appearance:none;flex:none;display:grid;place-items:center;width:44px;min-height:44px;margin:0;padding:0;border:0;border-radius:inherit;background:none;font:inherit;color:var(--tobi-soft);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color var(--tobi-dur-1,.15s),color var(--tobi-dur-1,.15s)}${P} button:hover:not(:disabled){background:color-mix(in srgb,var(--tobi-ink) 8%,transparent);color:var(--tobi-ink)}${P} button:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:-5px}${P} button:disabled{cursor:not-allowed}${P} button svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}${P} button[data-visible] [data-eye=show],${P} button:not([data-visible]) [data-eye=hide]{display:none}@media (prefers-reduced-motion:reduce){${P},${P} button{transition:none}}@media (prefers-reduced-transparency:reduce){${P}{background:Canvas}}@media (forced-colors:active){${P}{border-color:CanvasText}${P}:has(input:focus-visible){outline:2px solid Highlight;outline-offset:2px}${P} button{color:ButtonText}${P} button:focus-visible{outline-color:Highlight}}`

type RootProps = ComponentProps<typeof Root>
type ControlProps = ComponentProps<typeof Control>

export type PasswordInputProps = Omit<RootProps, 'children' | 'onBlur' | 'onFocus'> &
  Pick<ControlProps, 'placeholder' | 'autoFocus' | 'minLength' | 'maxLength' | 'aria-invalid' | 'onBlur' | 'onFocus'> & {
    /** 보이기 단추의 이름. 하는 일로 짓고 그대로 둔다: 보이는지는 `aria-pressed`가 말한다. 기본 "Show password". */
    toggleLabel?: string
  }

/**
 * 비밀번호 칸과 보이기/숨기기 단추. 동작(입력 종류 바꾸기, 커서 지키기, 제출·페이지 떠날 때 다시 숨기기, 폼 값,
 * `Field`와의 이음)은 UI SDK의 PasswordInput. `id`, 이름과 설명(`aria-*`)은 칸에 붙는다.
 */
export function PasswordInput({
  toggleLabel = 'Show password',
  id,
  'aria-label': label,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  placeholder,
  autoFocus,
  minLength,
  maxLength,
  onBlur,
  onFocus,
  ...props
}: PasswordInputProps): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="password-input" css={CSS} />
      <Root {...props} data-tobi="password-input">
        <Control
          id={id}
          aria-label={label}
          aria-labelledby={labelledBy}
          aria-describedby={describedBy}
          aria-invalid={invalid}
          placeholder={placeholder}
          autoFocus={autoFocus}
          minLength={minLength}
          maxLength={maxLength}
          onBlur={onBlur}
          onFocus={onFocus}
          data-tobi="password-input-control"
        />
        <Toggle aria-label={toggleLabel} data-tobi="password-input-toggle">
          <svg viewBox="0 0 24 24" aria-hidden="true" data-eye="show">
            <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          <svg viewBox="0 0 24 24" aria-hidden="true" data-eye="hide">
            <path d="M10.6 5.6A9.8 9.8 0 0 1 12 5.5C18 5.5 21.5 12 21.5 12a17 17 0 0 1-2.6 3.4M6.6 6.6C3.9 8.4 2.5 12 2.5 12S6 18.5 12 18.5c1.9 0 3.5-.6 4.9-1.5M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18" />
          </svg>
        </Toggle>
      </Root>
    </>
  )
}
