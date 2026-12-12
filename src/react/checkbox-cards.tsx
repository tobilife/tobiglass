import { useId, type ComponentProps, type ReactElement, type ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Checkbox as Item, CheckboxGroup as Root } from './sdk/checkbox-cards'
import { Tokens } from './tokens'

const C = '[data-tobi=checkbox-card]'
// RadioCards와 같은 카드. 저마다 켜고 끄며, 체크 자리는 둥근 네모다
const CSS = `[data-tobi=checkbox-cards]{position:relative;display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,var(--cards-min,220px)),1fr))}${C}{appearance:none;position:relative;box-sizing:border-box;display:flex;flex-direction:column;gap:4px;min-width:0;min-height:44px;margin:0;padding:16px;padding-inline-end:52px;border:0;border-radius:var(--cards-radius,20px);font:inherit;color:var(--tobi-ink);text-align:start;cursor:pointer;-webkit-tap-highlight-color:transparent;--glass-tint:var(--tobi-tint);--glass-bevel:14;--glass-depth:20;--glass-blur:6;--glass-shadow:inset 0 0 0 1px var(--tobi-line),0 10px 28px -16px rgb(0 0 0/.45);background-color:var(--glass-tint);box-shadow:var(--glass-shadow);transition:box-shadow var(--tobi-dur-1,.15s),background-color var(--tobi-dur-1,.15s)}${C}[data-checked]{--glass-tint:color-mix(in srgb,var(--tobi-accent) 20%,transparent);--glass-shadow:inset 0 0 0 2px var(--tobi-accent),0 10px 28px -16px rgb(0 0 0/.45)}${C}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:3px}${C}[data-disabled]{opacity:.5;cursor:not-allowed}${C} .title{font-size:15px;font-weight:600;line-height:1.3}${C} .desc{font-size:13px;line-height:1.4;color:var(--tobi-soft)}${C} .mark{position:absolute;top:14px;inset-inline-end:14px;box-sizing:border-box;display:grid;place-items:center;width:24px;height:24px;border-radius:8px;border:1.5px solid var(--tobi-edge);background:var(--tobi-well);transition:background-color var(--tobi-dur-1,.15s),border-color var(--tobi-dur-1,.15s)}${C}[data-checked] .mark{border-color:var(--tobi-accent);background:var(--tobi-accent)}${C} svg{width:16px;height:16px;fill:none;stroke:var(--tobi-on-accent);stroke-width:3;stroke-linecap:round;stroke-linejoin:round}${C} path{stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset var(--tobi-dur-2,.22s) var(--tobi-ease-out,ease-out)}${C}[data-checked] path{stroke-dashoffset:0}@media (prefers-reduced-motion:reduce){${C},${C} .mark,${C} path{transition:none}}@media (prefers-reduced-transparency:reduce){${C}{background-color:Canvas}${C} .mark{background:Canvas}${C}[data-checked] .mark{background:var(--tobi-accent)}}@media (forced-colors:active){${C}[role]{border:2px solid CanvasText}${C}[role][data-checked]{border-color:Highlight}${C} .mark{forced-color-adjust:none;border-color:CanvasText;background:Canvas}${C}[data-checked] .mark{border-color:Highlight;background:Highlight}${C} svg{stroke:HighlightText}}`

const CHECK = (
  <svg viewBox="0 0 24 24">
    <path pathLength={1} d="M6.5 12.5l3.6 3.6 7.4-8" />
  </svg>
)

export type CheckboxCardsProps<T extends string = string> = Parameters<typeof Root<T>>[0]

/**
 * 저마다 켜고 끄는 카드 묶음. 동작(`role="group"`, 카드마다 탭 자리, Space, 같은 이름으로 보내는 폼 값, 필수)은
 * UI SDK의 CheckboxGroup과 Checkbox. 카드는 `CheckboxCard`. `aria-label`이나 `Label`로 이름을 준다.
 */
export function CheckboxCards<T extends string = string>(props: CheckboxCardsProps<T>): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="checkbox-cards" css={CSS} />
      <Root<T> {...props} data-tobi="checkbox-cards" />
    </>
  )
}

export type CheckboxCardProps = Omit<ComponentProps<typeof Item>, 'children'> & {
  /** 카드 제목. 체크박스의 이름이 된다. */
  children?: ReactNode
  /** 제목 아래의 설명. 체크박스의 `aria-describedby`가 된다. */
  description?: ReactNode
  /** 카드 유리. 기본 켜짐, `false`면 옅은 판, 객체면 유리 옵션. */
  glass?: boolean | Partial<GlassOptions>
}

/** 카드 하나: 카드 전체가 체크박스 버튼이다. 묶음 안에서는 `value`를 꼭 준다. */
export function CheckboxCard({ children, description, glass = true, ref, ...props }: CheckboxCardProps): ReactElement {
  const id = useId()
  const local = useGlass<HTMLButtonElement>(typeof glass === 'object' ? glass : {})
  const merged = useMergedRef(ref, local)
  return (
    <Item
      aria-labelledby={props['aria-label'] ? undefined : `${id}t`}
      aria-describedby={description == null ? undefined : `${id}d`}
      {...props}
      data-tobi="checkbox-card"
      ref={glass === false ? ref : merged}
    >
      <span id={`${id}t`} className="title">
        {children}
      </span>
      {description != null && (
        <span id={`${id}d`} className="desc">
          {description}
        </span>
      )}
      <span className="mark" aria-hidden="true">
        {CHECK}
      </span>
    </Item>
  )
}
