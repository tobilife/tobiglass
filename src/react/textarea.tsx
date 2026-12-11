import type { ComponentProps, ReactElement } from 'react'

import { WELL_CSS } from '../dom/skins/well'
import { lightCss, Style } from './parts'
import { Textarea as Root } from './sdk/textarea'
import { Tokens } from './tokens'

const CSS = `${lightCss(WELL_CSS, 'textarea')}[data-tobi=textarea]{min-height:96px;line-height:1.5;resize:vertical}`

export type TextareaProps = ComponentProps<typeof Root>

/** 여러 줄 입력 칸. 동작(값, `autoResize`, `Field`와의 이음)은 UI SDK의 Textarea, 겉모습은 `Input`과 같다. */
export function Textarea(props: TextareaProps): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="textarea" css={CSS} />
      <Root {...props} data-tobi="textarea" />
    </>
  )
}
