import { Children, createContext, isValidElement, useContext, useId, type ComponentProps, type ReactElement, type ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import { useGlass } from './use-glass'
import { Style } from './parts'
import { Checkbox as Check, CheckboxGroup as Root } from './sdk/checkbox-group'
import { Tokens } from './tokens'

const G = '[data-tobi=checkbox-group]'
const I = '[data-tobi=checkbox-group-item]'
const ON = `${I}:is([data-checked],[data-indeterminate])`
// 이름 붙은 체크박스 묶음. 줄 하나가 통째로 누름 영역(44pt)이고, 작은 유리 상자 옆에 제목과 설명이 선다.
// '모두 고르기'가 있으면 그 아래 줄들을 글 시작 쪽에서 들여 쓴다
const CSS = `${G}{position:relative;display:flex;flex-direction:column;gap:2px;min-width:0;color:var(--tobi-ink);font-size:15px}[data-tobi=checkbox-group-label]{padding-inline:8px;font-size:13px;font-weight:600}[data-tobi=checkbox-group-description]{padding-inline:8px;margin-bottom:4px;font-size:13px;color:var(--tobi-soft)}[data-tobi=checkbox-group-items]{display:flex;flex-direction:column;gap:2px}${G}[data-select-all] [data-tobi=checkbox-group-items]{padding-inline-start:30px}${I}{appearance:none;box-sizing:border-box;display:flex;align-items:flex-start;gap:12px;width:100%;min-height:44px;margin:0;padding:11px 8px;border:0;border-radius:12px;background:none;font:inherit;color:inherit;text-align:start;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color var(--tobi-dur-1,.15s)}${I}:hover:not([data-disabled]){background:color-mix(in srgb,var(--tobi-ink) 6%,transparent)}${I}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:0}${I}[data-disabled]{opacity:.45;cursor:not-allowed}${I} .lid{position:relative;flex:none;width:22px;height:22px;margin-top:-1px;border-radius:7px}${I} .box{position:absolute;inset:0;border-radius:inherit;--glass-tint:var(--tobi-well);--glass-shadow:inset 0 0 0 1px var(--tobi-edge),0 1px 3px rgb(0 0 0/.18);background-color:var(--glass-tint);box-shadow:var(--glass-shadow);transition:scale var(--tobi-dur-2,.18s) var(--tobi-ease-spring,cubic-bezier(.3,1.6,.5,1))}${I}:active:not([data-disabled]) .box{scale:.9}${ON} .box{--glass-tint:var(--tobi-accent);--glass-solid:var(--tobi-accent);--glass-shadow:0 1px 3px rgb(0 0 0/.18)}${I} svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;fill:none;stroke:var(--tobi-on-accent);stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}${I} path{stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset var(--tobi-dur-2,.22s) var(--tobi-ease-out,ease-out)}${I}[data-checked] .check,${I}[data-indeterminate] .dash{stroke-dashoffset:0}${I} .text{display:grid;gap:2px;min-width:0}${I} .title{line-height:1.3}${I} .desc{font-size:13px;line-height:1.4;color:var(--tobi-soft)}@media (prefers-reduced-motion:reduce){${I},${I} .box,${I} path{transition:none}}@media (prefers-reduced-transparency:reduce){${I} .box{background-color:var(--glass-solid,Canvas)}}@media (forced-colors:active){${I} .lid{forced-color-adjust:none}${I} .box{background:Canvas!important;border:1px solid CanvasText}${ON} .box{background:Highlight!important;border-color:Highlight}${I} svg{stroke:HighlightText}}`
// 체크 표시와 '일부 선택' 줄 (skins/checkbox의 것과 같은 그림). 그 모듈을 부르면 체크박스 CSS까지 딸려 와서 옮겨 적는다
const MARK = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path className="check" pathLength={1} d="M6.5 12.5l3.6 3.6 7.4-8" />
    <path className="dash" pathLength={1} d="M7 12h10" />
  </svg>
)
// 상자 유리 (skins/checkbox의 CHECKBOX_GLASS와 같다)
const LID: Partial<GlassOptions> = { bevel: 6, depth: 10, blur: 2, specular: 0.5, fallbackBlur: 4 }

// 상자 유리 옵션을 묶음에서 줄로 건넨다 (`false`면 유리 없이)
const Lid = createContext<Partial<GlassOptions> | false>({})

export type CheckboxGroupProps<T extends string = string> = Omit<Parameters<typeof Root<T>>[0], 'children'> & {
  /** 보이는 묶음 이름. 없으면 `aria-label`로 이름을 준다. */
  label?: ReactNode
  /** 이름 아래의 도움말. 묶음의 `aria-describedby`가 된다. */
  description?: ReactNode
  /** '모두 고르기' 상자의 라벨. 주면 맨 위에 그 상자가 서고, 일부만 고르면 '일부 선택'이 된다. */
  selectAll?: ReactNode
  /** 상자 유리 옵션. `false`면 유리 없이. */
  glass?: Partial<GlassOptions> | false
  children?: ReactNode
}

/**
 * 이름 붙은 체크박스 묶음. 동작(`role="group"`, 같은 이름으로 보내는 폼 값, '모두 고르기'의 일부 선택과
 * `aria-controls`, 필수)은 UI SDK의 CheckboxGroup과 Checkbox. 줄은 `CheckboxGroupItem`.
 */
export function CheckboxGroup<T extends string = string>({ label, description, selectAll, glass = {}, allValues, children, ...props }: CheckboxGroupProps<T>): ReactElement {
  const id = useId()
  // 바로 아래 줄들의 value: 서버에서도 '모두 고르기'의 상태가 맞게 그려진다
  const found = Children.toArray(children).flatMap((child) => (isValidElement<CheckboxGroupItemProps>(child) && child.type === CheckboxGroupItem && child.props.value ? [child.props.value as T] : []))
  return (
    <>
      <Tokens />
      <Style name="checkbox-group" css={CSS} />
      <Lid value={glass}>
        <Root<T>
          aria-labelledby={label == null ? undefined : `${id}l`}
          aria-describedby={description == null ? undefined : `${id}d`}
          {...props}
          allValues={allValues ?? (found.length ? found : undefined)}
          data-tobi="checkbox-group"
          data-select-all={selectAll == null ? undefined : ''}
        >
          {label != null && (
            <span id={`${id}l`} data-tobi="checkbox-group-label">
              {label}
            </span>
          )}
          {description != null && (
            <span id={`${id}d`} data-tobi="checkbox-group-description">
              {description}
            </span>
          )}
          {selectAll != null && <CheckboxGroupItem parent>{selectAll}</CheckboxGroupItem>}
          <div data-tobi="checkbox-group-items">{children}</div>
        </Root>
      </Lid>
    </>
  )
}

export type CheckboxGroupItemProps = Omit<ComponentProps<typeof Check>, 'children'> & {
  /** 줄의 제목. 상자의 이름이 된다. */
  children?: ReactNode
  /** 제목 아래의 작은 설명. 상자의 `aria-describedby`가 된다. */
  description?: ReactNode
}

/** 묶음 안의 줄 하나: 줄 전체가 체크박스 버튼이다. 묶음 안에서는 `value`를 꼭 준다. */
export function CheckboxGroupItem({ children, description, ...props }: CheckboxGroupItemProps): ReactElement {
  const id = useId()
  const lid = useContext(Lid)
  const box = useGlass<HTMLSpanElement>(lid === false ? LID : { ...LID, ...lid })
  return (
    <Check
      aria-labelledby={props['aria-label'] ? undefined : `${id}t`}
      aria-describedby={description == null ? undefined : `${id}d`}
      {...props}
      data-tobi="checkbox-group-item"
    >
      <span className="lid">
        <span className="box" ref={lid === false ? undefined : box} />
        {MARK}
      </span>
      <span className="text">
        <span id={`${id}t`} className="title">
          {children}
        </span>
        {description != null && (
          <span id={`${id}d`} className="desc">
            {description}
          </span>
        )}
      </span>
    </Check>
  )
}
