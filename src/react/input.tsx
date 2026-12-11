import type { ComponentProps, ReactElement } from 'react'

import { WELL_CSS } from '../dom/skins/well'
import { lightCss, Style } from './parts'
import { Input as Root } from './sdk/input'
import { Tokens } from './tokens'

const CSS = lightCss(WELL_CSS, 'input')

export type InputProps = ComponentProps<typeof Root>

/** 한 줄 입력 칸. 동작(값, `Field`와의 이음)은 UI SDK의 Input, 겉모습은 템플릿의 오목한 칸. */
export function Input(props: InputProps): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="input" css={CSS} />
      <Root {...props} data-tobi="input" />
    </>
  )
}
