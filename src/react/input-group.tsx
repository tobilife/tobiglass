import type { ComponentProps, MouseEvent, ReactElement } from 'react'

import { Style } from './parts'
import { Tokens } from './tokens'

const G = '[data-tobi=input-group]'
const A = '[data-tobi=input-group-addon]'
// 오목한 우물 하나에 앞뒤 덧붙이(글자, 아이콘, 단추)와 입력 칸. 초점 링은 우물 전체에 (:focus-within).
// 안의 칸(tobiglass Input이든 맨 <input>이든)은 제 테두리와 링을 벗는다: :not(#_)로 Input의 스타일보다 앞선다
const CSS = `${G}{box-sizing:border-box;display:flex;align-items:center;gap:6px;width:100%;min-height:44px;padding-inline:14px;border-radius:var(--field-radius,14px);border:1px solid var(--tobi-edge);background:var(--tobi-well);color:var(--tobi-ink);cursor:text;transition:border-color var(--tobi-dur-1,.15s),box-shadow var(--tobi-dur-1,.15s)}${G}:focus-within{border-color:var(--tobi-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--tobi-accent) 30%,transparent)}${G}:has(>:is(input,textarea):disabled){opacity:.55;cursor:not-allowed}${G}:has(>[aria-invalid=true]){border-color:var(--tobi-danger)}${G}>:is(input,textarea):not(#_){flex:1;min-width:0;width:auto;margin:0;padding:11px 0;border:0;border-radius:0;background:none;box-shadow:none;outline:none;opacity:1;font:inherit;font-size:16px;line-height:1.4;color:inherit}${G}>:is(input,textarea)::placeholder{color:var(--tobi-soft);opacity:1}${A}{display:flex;align-items:center;gap:4px;flex:none;color:var(--tobi-soft);font-size:15px;line-height:1.2;white-space:nowrap}${A} svg{width:18px;height:18px}@media (prefers-reduced-motion:reduce){${G}{transition:none}}@media (prefers-reduced-transparency:reduce){${G}{background:Canvas}}@media (forced-colors:active){${G}{border-color:CanvasText}${G}:focus-within{outline:2px solid Highlight;outline-offset:1px}}`

export type InputGroupProps = ComponentProps<'div'>

/** 칸 바깥에서 고를 수 있는 것: 이것을 누르면 칸으로 초점을 옮기지 않는다 */
const OWN = 'input,textarea,select,button,a[href],label,[tabindex],[contenteditable]'

/**
 * 입력 칸 하나를 앞뒤 덧붙이(`InputGroupAddon`)와 함께 한 우물에 담는다.
 * 덧붙이의 글자나 아이콘을 누르면 칸에 초점이 간다(라벨처럼). 덧붙이는 칸의 이름도 값도 아니다:
 * 읽혀야 하는 글자("https://")면 덧붙이에 `id`를 주고 칸의 `aria-describedby`로 잇는다. 동작이 단순해 UI SDK를 쓰지 않는다.
 */
export function InputGroup({ onMouseDown, ...props }: InputGroupProps): ReactElement {
  const focusField = (event: MouseEvent<HTMLDivElement>): void => {
    onMouseDown?.(event)
    if (event.defaultPrevented || event.button !== 0) return
    const group = event.currentTarget
    const own = (event.target as Element).closest(OWN)
    if (own && group.contains(own)) return
    const field = group.querySelector<HTMLInputElement | HTMLTextAreaElement>('input:not([type=hidden]),textarea')
    if (!field || field.disabled) return
    // 글자 선택이 시작되지 않게 막고 칸으로 초점을 옮긴다
    event.preventDefault()
    field.focus()
  }
  return (
    <>
      <Tokens />
      <Style name="input-group" css={CSS} />
      <div {...props} data-tobi="input-group" onMouseDown={focusField} />
    </>
  )
}

export type InputGroupAddonProps = ComponentProps<'div'>

/** 칸 앞이나 뒤에 붙는 글자, 아이콘, 단추. 순서대로 놓이고 오른쪽에서 왼쪽 쓰기에서는 뒤집힌다. */
export const InputGroupAddon = (props: InputGroupAddonProps): ReactElement => <div {...props} data-tobi="input-group-addon" />
