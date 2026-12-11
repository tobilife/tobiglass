import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { CHECK, POPUP_AWAY, POPUP_BOX, popupItems } from '../dom/skins/popup'
import { WELL_CSS } from '../dom/skins/well'
import { useGlass } from './use-glass'
import { lightCss, Style, useMergedRef } from './parts'
import { Combobox, ComboboxContent as Content, ComboboxEmpty, ComboboxInput as Input, ComboboxItem as Item, ComboboxItemIndicator, ComboboxLabel, ComboboxList } from './sdk/combobox'
import { mapChildren, Tokens } from './tokens'

const C = '[data-tobi=combobox-list]'
// 입력 칸은 글자를 읽기 쉬운 오목한 칸(Input과 같다), 후보 목록은 셀렉트와 같은 유리판에 체크 표시
const CSS = `${lightCss(WELL_CSS, 'combobox')}${C}{${POPUP_BOX};min-width:var(--anchor-width,220px)}${C}:is([data-starting-style],[data-ending-style]){${POPUP_AWAY}}${popupItems(`${C} [role=option]`)}${C} [data-slot$=item-indicator]{margin-inline-start:auto;color:var(--tobi-accent);display:grid}${C} svg{width:17px;height:17px;flex:none;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}${C} [data-slot$=empty]{padding:10px 12px;color:var(--tobi-soft)}${C} [data-slot$=empty]:empty{display:none}${C} [hidden]{display:none!important}[data-slot=combobox-label]{display:block;margin-bottom:6px;font-weight:600;color:var(--tobi-ink)}@media (prefers-reduced-motion:reduce){${C}{transition:opacity .15s}${C}:is([data-starting-style],[data-ending-style]){scale:1}}@media (forced-colors:active){${C}{border:1px solid CanvasText}}`

const TICK = (
  <ComboboxItemIndicator>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={CHECK} />
    </svg>
  </ComboboxItemIndicator>
)

export type ComboboxInputProps = ComponentProps<typeof Input>

/** 글을 쳐서 후보를 좁히는 칸. 겉모습은 `Input`과 같은 오목한 칸이다: 글자가 유리 뒤에서 흔들리지 않게. */
export function ComboboxInput(props: ComboboxInputProps): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="combobox" css={CSS} />
      <Input {...props} data-tobi="combobox" />
    </>
  )
}

export type ComboboxContentProps = ComponentProps<typeof Content> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
}

/**
 * 후보 목록의 유리판. 동작(걸러 내기, 화살표, Enter로 고르기, 폼 값, 읽어 주기)은 UI SDK의 Combobox.
 * 후보는 `ComboboxList` 안의 `ComboboxItem`, 맞는 것이 없을 때의 말은 `ComboboxEmpty`.
 */
export function ComboboxContent({ glass, ref, sideOffset = 8, ...props }: ComboboxContentProps): ReactElement {
  const merged = useMergedRef(ref, useGlass<HTMLDivElement>(glass))
  return (
    <>
      <Style name="combobox" css={CSS} />
      <Content sideOffset={sideOffset} {...props} data-tobi="combobox-list" ref={merged} />
    </>
  )
}

/** 후보 하나. 고른 것에는 끝에 체크 표시가 붙는다. */
export function ComboboxItem({ children, ...props }: ComponentProps<typeof Item>): ReactElement {
  return (
    <Item {...props}>
      {mapChildren(children, (node) => (
        <>
          {node}
          {TICK}
        </>
      ))}
    </Item>
  )
}

export { Combobox, ComboboxEmpty, ComboboxItemIndicator, ComboboxLabel, ComboboxList }
