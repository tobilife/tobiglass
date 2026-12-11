import { useMemo, type ComponentProps, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { RADIO_CSS, RADIO_GLASS } from '../dom/skins/radio'
import { useGlass } from './use-glass'
import { lightCss, Style, withParts } from './parts'
import { Radio as Item, RadioGroup as Root, type RadioState } from './sdk/radio-group'
import { Tokens } from './tokens'

const CSS = `${lightCss(RADIO_CSS, 'radio')}[data-tobi=radio-group]{position:relative;display:grid;gap:12px;justify-items:start}[data-tobi=radio-group][aria-orientation=horizontal]{display:flex;flex-wrap:wrap;gap:12px 20px}`

export type RadioGroupProps<T extends string = string> = Parameters<typeof Root<T>>[0]

/** 하나를 고르는 라디오 묶음. 동작(역할, 화살표, 폼 값, 라벨)은 UI SDK의 RadioGroup. 선택지는 `Radio`. */
export function RadioGroup<T extends string = string>(props: RadioGroupProps<T>): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="radio" css={CSS} />
      <Root<T> {...props} data-tobi="radio-group" />
    </>
  )
}

export type RadioProps = ComponentProps<typeof Item> & {
  /** 동그라미 유리 옵션. */
  glass?: Partial<GlassOptions>
}

/** 라디오 하나: 둥근 유리 안에 점이 차오르고, `children`이 그 옆의 라벨이 된다. */
export function Radio({ glass, children, ...props }: RadioProps): ReactElement {
  const options = useMemo(() => ({ ...RADIO_GLASS, ...glass }), [glass])
  const box = useGlass<HTMLSpanElement>(options)
  return (
    <Item {...props} data-tobi="radio">
      {withParts<RadioState>(<span className="box" ref={box} />, children)}
    </Item>
  )
}
