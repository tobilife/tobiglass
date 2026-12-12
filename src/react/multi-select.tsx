import type { ComponentProps, CSSProperties, ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import { CHECK, POPUP_AWAY, POPUP_BOX, popupItems } from '../dom/skins/popup'
import { Style, useMergedRef } from './parts'
import { Combobox, ComboboxChip as Chip, ComboboxChipRemove as Remove, ComboboxChips as Chips, ComboboxContent as Content, ComboboxEmpty, ComboboxInput as Input, ComboboxItem as Item, ComboboxItemIndicator as Indicator, ComboboxLabel as Label, ComboboxList, type ComboboxProps, ComboboxValue } from './sdk/multi-select'
import { mapChildren, Tokens } from './tokens'
import { useGlass } from './use-glass'

const W = '[data-tobi=multi-select]'
const T = '[data-tobi=multi-select-chip]'
const X = '[data-tobi=multi-select-remove]'
const I = '[data-tobi=multi-select-input]'
const C = '[data-tobi=multi-select-list]'
const O = `${C} [role=option]`
// 오목한 우물 하나 안에 고른 것들의 알약과 이어 치는 칸. 초점 링은 우물 전체에 (:focus-within), 화살표로 간 알약에는 따로.
// 알약의 ×는 28px이지만 가상 테두리(::before)로 44pt를 받는다. 목록은 셀렉트와 같은 유리판에 고른 줄마다 체크
const CSS = `${W}{box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:6px;width:100%;min-height:48px;padding:6px 8px;border-radius:var(--field-radius,14px);border:1px solid var(--tobi-edge);background:var(--tobi-well);color:var(--tobi-ink);cursor:text;transition:border-color var(--tobi-dur-1,.15s),box-shadow var(--tobi-dur-1,.15s)}${W}:focus-within{border-color:var(--tobi-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--tobi-accent) 30%,transparent)}${W}[data-disabled]{opacity:.55;cursor:not-allowed}${I}{flex:1;min-width:8ch;margin:0;padding:6px;border:0;background:none;outline:none;font:inherit;font-size:16px;line-height:1.4;color:inherit}${I}::placeholder{color:var(--tobi-soft);opacity:1}${T}{display:inline-flex;align-items:center;gap:2px;height:32px;padding-inline:12px 2px;border-radius:999px;font-size:14px;font-weight:600;background:color-mix(in srgb,var(--tobi-accent) 16%,transparent);outline:none;cursor:default;transition:scale .3s cubic-bezier(.2,1.5,.4,1),opacity .18s}@starting-style{${T}{scale:.5;opacity:0}}${T}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:1px}${X}{position:relative;display:grid;place-items:center;width:28px;height:28px;margin:0;padding:0;border:0;border-radius:999px;background:none;color:inherit;font:inherit;cursor:pointer}${X}::before{content:"";position:absolute;inset:-8px}${X}:hover{background:color-mix(in srgb,var(--tobi-ink) 12%,transparent)}${X} svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round}[data-tobi=multi-select-label]{display:block;margin-bottom:6px;font-weight:600;color:var(--tobi-ink)}${C}{${POPUP_BOX};min-width:var(--anchor-width,220px)}${C}:is([data-starting-style],[data-ending-style]){${POPUP_AWAY}}${popupItems(O)}${O}{min-height:44px}${C} [data-slot$=item-indicator]{margin-inline-start:auto;color:var(--tobi-accent);display:grid}${C} svg{width:17px;height:17px;flex:none;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}${C} [data-slot$=empty]{padding:10px 12px;color:var(--tobi-soft)}${C} [data-slot$=empty]:empty,${C} [hidden]{display:none!important}@media (prefers-reduced-motion:reduce){${W},${T}{transition:none}${C}{transition:opacity .15s}${C}:is([data-starting-style],[data-ending-style]){scale:1}}@media (prefers-reduced-transparency:reduce){${W}{background:Canvas}}@media (forced-colors:active){${W}{border-color:CanvasText}${W}:focus-within{outline:2px solid Highlight;outline-offset:1px}${T}{border:1px solid CanvasText}${T}:focus-visible{outline-color:Highlight}${C}{border:1px solid CanvasText}${C} [data-slot$=item-indicator]{color:inherit}}`

const CROSS = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)

const TICK = (
  <Indicator>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={CHECK} />
    </svg>
  </Indicator>
)

const Root = Combobox as (props: ComboboxProps<string, true>) => ReactNode

export type MultiSelectProps = Omit<ComboboxProps<string, true>, 'multiple'>

/**
 * 여럿 고르기. 고른 것은 칸 안의 알약이 되고 폼에는 하나에 값 하나씩 간다 (`FormData.getAll(name)`).
 * 동작(걸러 내기, 목록을 연 채 켜고 끄기, 빈 칸의 Backspace, 알약 사이 화살표, Delete, 읽어 주기)은 UI SDK의 Combobox(`multiple`).
 */
export function MultiSelect(props: MultiSelectProps): ReactElement {
  return <Root {...(props as ComboboxProps<string, true>)} multiple />
}

export type MultiSelectLabelProps = ComponentProps<typeof Label>

/** 칸의 보이는 이름. 알약 묶음(toolbar)의 이름도 된다. */
export function MultiSelectLabel(props: MultiSelectLabelProps): ReactElement {
  return <Label {...props} data-tobi="multi-select-label" />
}

export type MultiSelectInputProps = Omit<ComponentProps<typeof Input>, 'className' | 'style'> & {
  /** 바깥 우물에 붙는다. 나머지 속성은 입력 칸으로 간다. */
  className?: string
  /** 바깥 우물에 붙는다 (너비 같은 것). */
  style?: CSSProperties
  /** 알약 × 단추의 이름. 기본 "Remove <이름>". */
  removeLabel?: (label: string) => string
}

/** 고른 것들의 알약과 걸러 낼 글을 치는 칸을 담은 오목한 우물. */
export function MultiSelectInput({ className, style, removeLabel = (label) => `Remove ${label}`, ...props }: MultiSelectInputProps): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="multi-select" css={CSS} />
      <Chips data-tobi="multi-select" className={className} style={style}>
        <ComboboxValue>
          {(state) =>
            (Array.isArray(state.value) ? (state.value as string[]) : []).map((value) => (
              <Chip key={value} value={value} data-tobi="multi-select-chip">
                {(chip) => (
                  <>
                    {chip.label}
                    <Remove data-tobi="multi-select-remove" aria-label={removeLabel(chip.label)}>
                      {CROSS}
                    </Remove>
                  </>
                )}
              </Chip>
            ))
          }
        </ComboboxValue>
        <Input {...props} data-tobi="multi-select-input" />
      </Chips>
    </>
  )
}

export type MultiSelectContentProps = ComponentProps<typeof Content> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
}

/** 후보 목록의 유리판. 고르면 열린 채로 남아 이어서 고를 수 있다. */
export function MultiSelectContent({ glass, ref, sideOffset = 8, ...props }: MultiSelectContentProps): ReactElement {
  const merged = useMergedRef(ref, useGlass<HTMLDivElement>(glass))
  return (
    <>
      <Style name="multi-select" css={CSS} />
      <Content sideOffset={sideOffset} {...props} data-tobi="multi-select-list" ref={merged} />
    </>
  )
}

export type MultiSelectItemProps = ComponentProps<typeof Item<string>>

/** 후보 하나. 고른 것에는 끝에 체크 표시가 붙는다. */
export function MultiSelectItem({ children, ...props }: MultiSelectItemProps): ReactElement {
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

export { ComboboxEmpty as MultiSelectEmpty, ComboboxList as MultiSelectList }
