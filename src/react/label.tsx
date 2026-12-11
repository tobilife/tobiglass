import type { ComponentProps, ReactElement } from 'react'

import { Style } from './parts'
import { Label as Root } from './sdk/label'
import { mapChildren, Tokens } from './tokens'

const L = '[data-tobi=label]'
const M = '[data-tobi=label-required]'
// 템플릿의 .field 라벨: 작고 굵은 글자. 체크박스나 라디오를 감싸면 한 줄로 나란히, 44pt 높이로 누르기 쉽게
const CSS = `${L}{display:inline-block;color:var(--tobi-ink);font-size:13px;font-weight:600;line-height:1.35;-webkit-tap-highlight-color:transparent}${L}:has(input:is([type=checkbox],[type=radio])){display:inline-flex;align-items:center;gap:8px;min-height:44px;font-size:15px;font-weight:500}${M}{margin-inline-start:2px;color:var(--tobi-danger);font-weight:700}[data-tobi=sr]{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}@media (forced-colors:active){${M}{color:CanvasText}}`

export type LabelProps = ComponentProps<typeof Root> & {
  /** 필수 칸 표시. 별표는 보이기만 하고, 읽는 프로그램은 `requiredLabel`을 읽는다. */
  required?: boolean
  /** 필수 표시 대신 읽는 말. 기본 "required". */
  requiredLabel?: string
}

/**
 * 어떤 조작 요소에든 이름을 붙이는 라벨. `htmlFor`나 감싸기로 잇는다.
 * `<label>`이 닿지 못하는 것(라디오 묶음, 슬라이더, 별점)에는 UI SDK의 Label이 `aria-labelledby`를 쓰고, 누르면 초점을 옮긴다.
 */
export function Label({ required, requiredLabel = 'required', children, ...props }: LabelProps): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="label" css={CSS} />
      <Root {...props} data-tobi="label">
        {required
          ? mapChildren(children, (node) => (
              <>
                {node}{' '}
                {/* 별표는 읽지 않고, 숨긴 말 하나만 읽는다: "Email required" */}
                <span data-tobi="label-required" aria-hidden="true">
                  *
                </span>
                <span data-tobi="sr">{requiredLabel}</span>
              </>
            ))
          : children}
      </Root>
    </>
  )
}
