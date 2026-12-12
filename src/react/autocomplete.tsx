import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { POPUP_AWAY, POPUP_BOX, popupItems } from '../dom/skins/popup'
import { WELL_CSS } from '../dom/skins/well'
import { lightCss, Style, useMergedRef } from './parts'
import { Autocomplete, AutocompleteContent as Content, AutocompleteEmpty, AutocompleteInput as Input, AutocompleteItem as Item, AutocompleteItemText as ItemText, AutocompleteLabel as Label, AutocompleteList } from './sdk/autocomplete'
import { Tokens } from './tokens'
import { useGlass } from './use-glass'

const C = '[data-tobi=autocomplete-list]'
const O = `${C} [role=option]`
// 칸은 Input과 같은 오목한 우물(글자가 유리 뒤에서 흔들리지 않게), 제안 목록은 셀렉트와 같은 유리판.
// 콤보박스와 달리 고른 표시(체크)가 없다: 제안은 글을 채울 뿐, 값은 언제나 친 글이다. 친 글과 맞는 부분은 <mark>로 밑줄
const CSS = `${lightCss(WELL_CSS, 'autocomplete')}[data-tobi=autocomplete-label]{display:block;margin-bottom:6px;font-weight:600;color:var(--tobi-ink)}${C}{${POPUP_BOX};min-width:var(--anchor-width,220px)}${C}:is([data-starting-style],[data-ending-style]){${POPUP_AWAY}}${popupItems(O)}${O}{min-height:44px}${C} mark{background:none;color:inherit;font-weight:750;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:3px}${C} [data-slot$=empty]{padding:10px 12px;color:var(--tobi-soft)}${C} [data-slot$=empty]:empty,${C} [hidden]{display:none!important}@media (prefers-reduced-motion:reduce){${C}{transition:opacity .15s}${C}:is([data-starting-style],[data-ending-style]){scale:1}}@media (prefers-reduced-transparency:reduce){[data-tobi=autocomplete]{background:Canvas}}@media (forced-colors:active){${C}{border:1px solid CanvasText}}`

export type AutocompleteLabelProps = ComponentProps<typeof Label>

/** 칸의 보이는 이름. */
export function AutocompleteLabel(props: AutocompleteLabelProps): ReactElement {
  return <Label {...props} data-tobi="autocomplete-label" />
}

export type AutocompleteInputProps = ComponentProps<typeof Input>

/** 글을 치는 칸. 친 글이 곧 값이고 `Autocomplete`의 `name`으로 폼에 간다. 겉모습은 `Input`과 같은 오목한 칸. */
export function AutocompleteInput(props: AutocompleteInputProps): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="autocomplete" css={CSS} />
      <Input {...props} data-tobi="autocomplete" />
    </>
  )
}

export type AutocompleteContentProps = ComponentProps<typeof Content> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
}

/**
 * 제안 목록의 유리판. 동작(걸러 내기, 화살표, Enter로 채우기, Escape, 읽어 주기)은 UI SDK의 Autocomplete.
 * 제안은 `AutocompleteList` 안의 `AutocompleteItem`, 맞는 것이 없을 때의 말은 `AutocompleteEmpty`.
 */
export function AutocompleteContent({ glass, ref, sideOffset = 8, ...props }: AutocompleteContentProps): ReactElement {
  const merged = useMergedRef(ref, useGlass<HTMLDivElement>(glass))
  return (
    <>
      <Style name="autocomplete" css={CSS} />
      <Content sideOffset={sideOffset} {...props} data-tobi="autocomplete-list" ref={merged} />
    </>
  )
}

export type AutocompleteItemProps = ComponentProps<typeof Item>

/** 제안 하나. 글만 주면 친 글과 맞는 부분에 밑줄을 긋는다. 고르면 칸이 이 글로 채워진다. */
export function AutocompleteItem({ children, ...props }: AutocompleteItemProps): ReactElement {
  return <Item {...props}>{typeof children === 'string' ? <ItemText data-tobi="autocomplete-text">{children}</ItemText> : children}</Item>
}

export { Autocomplete, AutocompleteEmpty, AutocompleteList }
