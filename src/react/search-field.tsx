import type { ComponentProps, CSSProperties, ReactElement } from 'react'

import { Style } from './parts'
import { Input, InputClear, InputGroup } from './sdk/search-field'
import { Tokens } from './tokens'

const G = '[data-tobi=search-field]'
const I = '[data-tobi=search-field-input]'
const C = '[data-tobi=search-field-clear]'
// 오목한 알약 우물 하나 안에 돋보기, 입력, 지우기 단추. 초점 링은 우물 전체에 (:focus-within).
// 지우기 단추는 28px 원이지만 가상 테두리(::before)로 44pt를 받는다. 브라우저의 자체 지우기(×)는 숨긴다
const CSS = `${G}{box-sizing:border-box;display:flex;align-items:center;gap:8px;width:100%;min-height:44px;padding-inline:12px 6px;border-radius:var(--field-radius,999px);border:1px solid var(--tobi-edge);background:var(--tobi-well);color:var(--tobi-ink);cursor:text;transition:border-color var(--tobi-dur-1,.15s),box-shadow var(--tobi-dur-1,.15s)}${G}:focus-within{border-color:var(--tobi-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--tobi-accent) 30%,transparent)}${G}:has(${I}:disabled){opacity:.55;cursor:not-allowed}${G}:has([aria-invalid=true]){border-color:var(--tobi-danger)}[data-tobi=search-field-icon]{flex:none;width:18px;height:18px;color:var(--tobi-soft)}${I}{flex:1;min-width:0;width:auto;margin:0;padding:11px 0;border:0;background:none;outline:none;font:inherit;font-size:16px;line-height:1.4;color:inherit;appearance:none}${I}::placeholder{color:var(--tobi-soft);opacity:1}${I}::-webkit-search-cancel-button,${I}::-webkit-search-decoration{display:none;-webkit-appearance:none}${C}{position:relative;flex:none;display:grid;place-items:center;width:28px;height:28px;margin:0;padding:0;border:0;border-radius:999px;background:color-mix(in srgb,var(--tobi-ink) 12%,transparent);font:inherit;color:var(--tobi-ink);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color .15s}${C}::before{content:"";position:absolute;inset:-8px}${C}:hover{background:color-mix(in srgb,var(--tobi-ink) 20%,transparent)}${C}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px}${C} svg{width:14px;height:14px}@media (prefers-reduced-motion:reduce){${G},${C}{transition:none}}@media (prefers-reduced-transparency:reduce){${G}{background:Canvas}}@media (forced-colors:active){${G}{border-color:CanvasText}${G}:focus-within{outline:2px solid Highlight;outline-offset:1px}${C}{border:1px solid ButtonText;color:ButtonText}}`

const ICON = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

export type SearchFieldProps = Omit<ComponentProps<typeof Input>, 'type' | 'className' | 'style'> & {
  /** 지우기 단추의 이름. 기본 "Clear search". */
  clearLabel?: string
  /** 바깥 우물에 붙는다. 나머지 속성은 입력 칸으로 간다. */
  className?: string
  /** 바깥 우물에 붙는다 (너비 같은 것). */
  style?: CSSProperties
}

/**
 * 검색 칸: 돋보기, `type="search"` 입력(역할 searchbox), 글자가 있을 때만 보이는 지우기 단추.
 * 동작(지우기, Escape로 비우기, 값, 폼 값, `Field`와의 이음)은 UI SDK의 Input·InputGroup·InputClear.
 * 이름은 `aria-label`이나 `Label`로 준다.
 */
export function SearchField({ clearLabel = 'Clear search', className, style, ...props }: SearchFieldProps): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="search-field" css={CSS} />
      {/* 우물의 돋보기나 빈 곳을 누르면 칸에 초점이 간다 (UI SDK InputGroup) */}
      <InputGroup className={className} style={style} data-tobi="search-field">
        <svg {...ICON} data-tobi="search-field-icon">
          <circle cx="11" cy="11" r="6.5" />
          <path d="m20 20-4.3-4.3" />
        </svg>
        {/* type은 늘 search: 역할이 searchbox가 되고 모바일 자판에 검색 키가 뜬다 */}
        <Input enterKeyHint="search" {...props} type="search" data-tobi="search-field-input" />
        <InputClear aria-label={clearLabel} data-tobi="search-field-clear">
          <svg {...ICON} strokeWidth={2.6}>
            <path d="M7 7l10 10M17 7 7 17" />
          </svg>
        </InputClear>
      </InputGroup>
    </>
  )
}
