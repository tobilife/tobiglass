import { Children, createContext, useContext, useMemo, type ComponentProps, type ReactElement, type ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Tokens } from './tokens'

const S = '[data-tobi=stepper]'
// 템플릿 91(결제 단계): 유리 띠 위에 번호 동그라미와 이름, 사이를 잇는 선. 지난 단계는 체크와 강조색 선
const CSS = `${S}{box-sizing:border-box;border-radius:var(--stepper-radius,28px);padding:14px 20px;color:var(--tobi-ink);--glass-tint:var(--tobi-tint);--glass-blur:10;--glass-bevel:14;--glass-depth:22;--glass-shadow:inset 0 0 0 1px var(--tobi-line),0 10px 30px -18px rgb(0 0 0/.4)}${S} ol{list-style:none;margin:0;padding:0;display:flex;align-items:center;gap:10px}${S} li{display:flex;align-items:center;gap:10px;flex:1;min-width:0}${S} li:last-child{flex:none}${S} li:not(:last-child)::after{content:"";flex:1;height:2px;min-width:12px;border-radius:2px;background:var(--tobi-edge);transition:background-color .4s}${S} li[data-state=complete]:not(:last-child)::after{background:var(--tobi-accent)}${S} .step{appearance:none;border:0;background:none;font:inherit;color:var(--tobi-soft);padding:4px 8px 4px 4px;border-radius:999px;display:flex;align-items:center;gap:10px;font-weight:600;font-size:14.5px;line-height:1.2;text-align:start;white-space:nowrap}${S} .n{width:34px;height:34px;border-radius:50%;flex:none;display:grid;place-items:center;box-sizing:border-box;font-size:14px;font-weight:700;border:2px solid var(--tobi-edge);font-variant-numeric:tabular-nums;transition:background-color .3s,border-color .3s,color .3s,box-shadow .3s,scale .3s cubic-bezier(.2,1.5,.4,1)}${S} .n svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}${S} [data-state=complete] .step{color:var(--tobi-ink)}${S} [data-state=complete] .n{background:var(--tobi-accent);border-color:var(--tobi-accent);color:var(--tobi-on-accent)}${S} button.step{cursor:pointer}${S} button.step:hover{background:color-mix(in srgb,var(--tobi-ink) 8%,transparent)}${S} button.step:active .n{scale:.88}${S} button.step:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px}${S} [data-state=current] .step{color:var(--tobi-ink)}${S} [data-state=current] .n{border-color:var(--tobi-accent);color:var(--tobi-accent);box-shadow:0 0 0 4px color-mix(in srgb,var(--tobi-accent) 22%,transparent)}${S} .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}@media (prefers-reduced-motion:reduce){${S} .n{scale:none!important}}@media (max-width:560px){${S} li:not([data-state=current]) .label{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}}@media (forced-colors:active){${S} [data-state=complete] .n,${S} [data-state=current] .n{border-color:Highlight}${S} li:not(:last-child)::after{background:CanvasText}}`

type Ctx = { value: number; onValueChange?: (index: number) => void; completedLabel: string }
const StepperContext = createContext<Ctx>({ value: 0, completedLabel: 'completed' })
const IndexContext = createContext(0)

export type StepState = 'complete' | 'current' | 'upcoming'

export type StepperProps = Omit<ComponentProps<'nav'>, 'onChange'> & {
  /** 지금 단계의 번호(0부터). 앞은 끝난 단계, 뒤는 남은 단계. */
  value: number
  /** 있으면 끝난 단계가 버튼이 되어, 눌린 단계의 번호로 부른다 (되돌아가 고치기). */
  onValueChange?: (index: number) => void
  /** 화면 읽기 프로그램이 끝난 단계 뒤에 읽는 말. 기본 `completed`. */
  completedLabel?: string
  /** 유리 옵션, 또는 `false`로 유리 없이. */
  glass?: boolean | Partial<GlassOptions>
}

/**
 * 여러 단계로 된 일(결제, 가입)의 단계 표시 (`<nav>` 안의 `<ol>`). 지금 단계에 `aria-current="step"`.
 * 고르는 동작이 따로 없어 UI SDK를 쓰지 않는다: 끝난 단계는 평범한 버튼이다.
 */
export function Stepper({ value, onValueChange, completedLabel = 'completed', glass = true, ref, children, ...props }: StepperProps): ReactElement {
  const options = useMemo(() => (typeof glass === 'object' ? glass : {}), [glass])
  const local = useGlass<HTMLElement>(options)
  const merged = useMergedRef(ref, local)
  const ctx = useMemo(() => ({ value, onValueChange, completedLabel }), [value, onValueChange, completedLabel])
  return (
    <>
      <Tokens />
      <Style name="stepper" css={CSS} />
      <nav aria-label="Progress" {...props} data-tobi="stepper" ref={glass ? merged : ref}>
        <StepperContext.Provider value={ctx}>
          <ol>
            {Children.toArray(children).map((child, i) => (
              <IndexContext.Provider value={i} key={i}>
                {child}
              </IndexContext.Provider>
            ))}
          </ol>
        </StepperContext.Provider>
      </nav>
    </>
  )
}

export type StepProps = Omit<ComponentProps<'li'>, 'children'> & {
  /** 단계 이름. */
  children: ReactNode
}

/** 단계 하나. 상태는 `Stepper`의 `value`로 정해지고 `data-state`(complete, current, upcoming)로 드러난다. */
export function Step({ children, ...props }: StepProps): ReactElement {
  const { value, onValueChange, completedLabel } = useContext(StepperContext)
  const index = useContext(IndexContext)
  const state: StepState = index < value ? 'complete' : index === value ? 'current' : 'upcoming'
  const inner = (
    <>
      <span className="n" aria-hidden="true">
        {state === 'complete' ? (
          <svg viewBox="0 0 24 24">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        ) : (
          index + 1
        )}
      </span>
      <span className="label">{children}</span>
      {state === 'complete' && <span className="sr">, {completedLabel}</span>}
    </>
  )
  return (
    <li {...props} data-state={state}>
      {state === 'complete' && onValueChange ? (
        <button type="button" className="step" onClick={() => onValueChange(index)}>
          {inner}
        </button>
      ) : (
        <span className="step" aria-current={state === 'current' ? 'step' : undefined}>
          {inner}
        </span>
      )}
    </li>
  )
}
