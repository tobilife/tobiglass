import { useLayoutEffect, useRef, type ComponentProps, type ReactElement } from 'react'

import { attachGlass, type GlassOptions } from '../dom/glass'
import { CHECKBOX_CSS, CHECKBOX_GLASS, CHECKBOX_MARK } from '../dom/skins/checkbox'
import { keyOf, lightCss, RESET, Style, withParts } from './parts'
import { Checkbox as Root, type CheckboxState } from './sdk/checkbox'

const NAME = 'checkbox'
const CSS = `${lightCss(CHECKBOX_CSS, NAME)}[data-tobi=${NAME}]${RESET}`
const MARK = { __html: CHECKBOX_MARK }

export type CheckboxProps = ComponentProps<typeof Root> & {
  /** 뚜껑 유리 옵션. `false`면 유리 없이. */
  glass?: Partial<GlassOptions> | false
}

/**
 * 유리 뚜껑 아래의 체크박스. 동작(역할, Space, 폼 값, '일부 선택', 라벨)은 UI SDK의 Checkbox,
 * 겉모습은 `<tobi-checkbox>`와 같은 스킨.
 */
export function Checkbox({ glass, children, ...props }: CheckboxProps): ReactElement {
  const box = useRef<HTMLSpanElement | null>(null)
  const glassKey = keyOf(glass)

  useLayoutEffect(() => {
    const options = JSON.parse(glassKey) as Partial<GlassOptions> | false | null
    if (options === false || !box.current) return
    const handle = attachGlass(box.current, { ...CHECKBOX_GLASS, ...options })
    return () => handle.destroy()
  }, [glassKey])

  return (
    <>
      <Style name={NAME} css={CSS} />
      <Root {...props} data-tobi={NAME}>
        {withParts<CheckboxState>(
          <>
            <span className="box" ref={box} />
            <span style={{ display: 'contents' }} dangerouslySetInnerHTML={MARK} />
          </>,
          children,
        )}
      </Root>
    </>
  )
}
