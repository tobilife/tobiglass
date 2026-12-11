import { useMemo, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Listbox as Root, ListboxGroup, ListboxGroupLabel, ListboxItem as Item, ListboxItemIndicator, ListboxSeparator, type ListboxProps as RootProps } from './sdk/listbox'
import { mapChildren, Tokens } from './tokens'

const R = '[data-tobi=listbox]'
const O = `${R} [role=option]`
const K = '[data-tobi=listbox-check]'
// 늘 보이는 고르기 목록. 기본은 오목한 우물(글을 읽기 쉽게), `glass`면 메뉴와 같은 유리판.
// 줄은 44pt 높이, 고른 줄은 옅은 강조색 바탕과 글 끝 쪽 체크. 초점 링은 줄 안쪽에(우물이 자르지 않게)
const CSS = `${R}{box-sizing:border-box;display:flex;flex-direction:column;gap:2px;min-width:200px;max-height:var(--listbox-max-height,320px);overflow:auto;padding:6px;border-radius:var(--listbox-radius,18px);border:1px solid var(--tobi-edge);background:var(--tobi-well);color:var(--tobi-ink);font-size:15px}${R}[data-glass]{border-color:transparent;--glass-tint:var(--tobi-panel);--glass-blur:12;--glass-bevel:12;--glass-depth:18;--glass-shadow:inset 0 0 0 1px var(--tobi-line),0 16px 40px -20px rgb(0 0 0/.45);background-color:var(--glass-tint)}${R}[data-orientation=horizontal]{flex-direction:row}${R}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px}${R}[data-disabled]{opacity:.55}${O}{box-sizing:border-box;display:flex;align-items:center;gap:12px;min-height:44px;padding:0 12px;border-radius:12px;outline:none;cursor:default;user-select:none;-webkit-tap-highlight-color:transparent;transition:background-color var(--tobi-dur-1,.15s)}${O}:is(:hover,[data-highlighted]){background:color-mix(in srgb,var(--tobi-ink) 7%,transparent)}${O}[data-selected]{background:color-mix(in srgb,var(--tobi-accent) 16%,transparent);font-weight:600}${O}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:-2px}${O}[data-disabled]{opacity:.45;cursor:not-allowed}[data-tobi=listbox-text]{flex:1;min-width:0}${K}{flex:none;display:grid;color:var(--tobi-accent)}${K} svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}${R} [data-slot=listbox-group-label]{padding:8px 12px 4px;font-size:13px;font-weight:600;color:var(--tobi-soft)}${R} [data-slot=listbox-separator]{flex:none;height:1px;margin:6px 8px;background:var(--tobi-edge)}@media (prefers-reduced-motion:reduce){${O}{transition:none}}@media (prefers-reduced-transparency:reduce){${R}{background:Canvas}}@media (forced-colors:active){${R}{border-color:CanvasText}${O}[data-selected]{background:Highlight;color:HighlightText;forced-color-adjust:none}${O}[data-highlighted]{outline:2px solid Highlight;outline-offset:-2px}${K}{color:inherit}}`

const CHECK = (
  <ListboxItemIndicator data-tobi="listbox-check">
    <svg viewBox="0 0 24 24">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  </ListboxItemIndicator>
)

export type ListboxProps<T = string, Multiple extends boolean | undefined = false> = RootProps<T, Multiple> & {
  /** 유리판으로 그린다. 기본은 오목한 우물. */
  glass?: boolean | Partial<GlassOptions>
}

/**
 * 늘 보이는 목록에서 하나(또는 `multiple`이면 여럿)를 고른다. 동작(화살표, Home·End, 첫 글자로 찾기, 고르기,
 * `aria-selected`, 폼 값, `Field`와의 이음)은 UI SDK의 Listbox. `aria-label`이나 `Label`로 이름을 준다.
 */
export function Listbox<T = string, Multiple extends boolean | undefined = false>({ glass = false, ref, ...props }: ListboxProps<T, Multiple>): ReactElement {
  const options = useMemo(() => (typeof glass === 'object' ? glass : {}), [glass])
  const local = useGlass<HTMLDivElement>(options)
  const merged = useMergedRef(ref, local)
  // 나머지 속성은 UI SDK의 것 그대로다. 제네릭에서 `glass`와 `ref`를 뺀 꼴을 TypeScript가 되돌려 맞추지 못해 한 번 바꿔 적는다
  const rest = props as unknown as RootProps<T, Multiple>
  return (
    <>
      <Tokens />
      <Style name="listbox" css={CSS} />
      <Root<T, Multiple> {...rest} data-tobi="listbox" data-glass={glass ? '' : undefined} ref={glass ? merged : ref} />
    </>
  )
}

export type ListboxItemProps<T = string> = Parameters<typeof Item<T>>[0]

/** 고를 수 있는 줄 하나. 고르면 글 끝 쪽에 체크가 붙는다. 글이 이름이다. */
export function ListboxItem<T = string>(props: ListboxItemProps<T>): ReactElement {
  return (
    <Item<T> {...props}>
      {mapChildren(props.children, (node) => (
        <>
          <span data-tobi="listbox-text">{node}</span>
          {CHECK}
        </>
      ))}
    </Item>
  )
}

export { ListboxGroup, ListboxGroupLabel, ListboxSeparator }
