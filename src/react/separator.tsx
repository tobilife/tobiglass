import type { ComponentProps, ReactElement } from 'react'

import { Style } from './parts'
import { Tokens } from './tokens'
import { Separator as Root } from './sdk/separator'

const S = '[data-tobi=separator]'
const CSS = `${S}{flex:none;margin:0;border:0;background:var(--separator-color,var(--tobi-edge))}${S}[data-orientation=horizontal]{width:100%;height:1px}${S}[data-orientation=vertical]{width:1px;min-height:1em;align-self:stretch}[data-tobi=separator-labelled]{display:flex;align-items:center;gap:12px;width:100%;color:var(--tobi-soft);font-size:13px;line-height:1.2}[data-tobi=separator-labelled]>${S}{flex:1;width:auto}[data-tobi=separator-labelled][data-orientation=vertical]{flex-direction:column;width:auto;align-self:stretch}[data-tobi=separator-labelled][data-orientation=vertical]>${S}{width:1px;height:auto}[data-tobi=separator-label]{flex:none}@media (forced-colors:active){${S}{background:CanvasText}}`

export type SeparatorProps = ComponentProps<typeof Root>

/**
 * 묶음 사이의 가는 선, 가로나 세로. 말(children)을 주면 양쪽에 선을 긋고 가운데에 둔다 ("or").
 * 역할(separator, 장식이면 none)은 UI SDK의 Separator.
 */
export function Separator({ children, ...props }: SeparatorProps): ReactElement {
  if (children == null)
    return (
      <>
        <Tokens />
        <Style name="separator" css={CSS} />
        <Root {...props} data-tobi="separator" />
      </>
    )
  // 말이 있으면 선은 장식이고 말을 읽는다: 구분선 역할은 안의 글자를 읽지 않기 때문이다
  // 받은 속성은 감싸는 div로 넘긴다. className·style이 상태 함수면 방향을 넘겨 부른다
  const { orientation = 'horizontal', className, style, ...rest } = props
  const dom: Record<string, unknown> = { ...rest }
  // UI SDK만 아는 속성은 div로 넘기지 않는다
  delete dom.decorative
  delete dom.render
  const state = { orientation } as never
  return (
    <>
      <Tokens />
      <Style name="separator" css={CSS} />
      <div
        {...(dom as ComponentProps<'div'>)}
        className={typeof className === 'function' ? className(state) : className}
        style={typeof style === 'function' ? style(state) : style}
        data-tobi="separator-labelled"
        data-orientation={orientation}
      >
        <Root decorative orientation={orientation} data-tobi="separator" />
        <span data-tobi="separator-label">{children as never}</span>
        <Root decorative orientation={orientation} data-tobi="separator" />
      </div>
    </>
  )
}
