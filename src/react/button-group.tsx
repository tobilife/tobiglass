import { useMemo, type ComponentProps, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Tokens } from './tokens'

const G = '[data-tobi=button-group]'
// WebGL 길(Safari·Firefox)은 유리 요소 맨 앞에 캔버스를 넣는다: 단추 규칙에서 뺀다
const C = `${G}>:not([data-tobiglass-canvas])`
// 캡슐 하나가 유리다. 안의 단추는 제 유리를 끄고 가는 선으로만 나뉜다 (유리 위에 유리를 겹치지 않는다)
const CSS = `${G}{display:inline-flex;align-items:stretch;border-radius:var(--button-group-radius,999px);overflow:hidden;color:var(--tobi-ink);--glass-tint:var(--tobi-tint);--glass-bevel:12;--glass-depth:20;--glass-blur:6;--glass-shadow:inset 0 0 0 1px var(--tobi-line),0 8px 22px -12px rgb(0 0 0/.4);background-color:var(--glass-tint);box-shadow:var(--glass-shadow)}${G}[data-orientation=vertical]{flex-direction:column;border-radius:var(--button-group-radius,22px)}${C}{appearance:none;flex:1 1 auto;box-sizing:border-box;min-height:44px;margin:0;padding:0 18px;border:0;border-radius:0;font:inherit;font-weight:600;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;--glass-mode:off;--glass-tint:transparent;--glass-shadow:none;background:none;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;transition:background-color .15s}${C}:hover{background:color-mix(in srgb,var(--tobi-ink) 7%,transparent)}${C}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:-3px;border-radius:inherit}${C}~:not([data-tobiglass-canvas]){border-inline-start:1px solid var(--tobi-line)}${G}[data-orientation=vertical]>:not([data-tobiglass-canvas])~:not([data-tobiglass-canvas]){border-inline-start:0;border-block-start:1px solid var(--tobi-line)}${C}:is(:disabled,[aria-disabled=true]){opacity:.45;cursor:not-allowed}@media (prefers-reduced-motion:reduce){${C}{transition:none}}@media (forced-colors:active){${G}{border:1px solid CanvasText}${C}~:not([data-tobiglass-canvas]){border-color:CanvasText}}`

export type ButtonGroupProps = ComponentProps<'div'> & {
  /** 단추들이 함께 하는 일. 묶음의 이름이다. */
  label: string
  /** 기본 가로줄. */
  orientation?: 'horizontal' | 'vertical'
  /** 캡슐 유리. 기본 켜짐. */
  glass?: boolean | Partial<GlassOptions>
}

/** 관련된 단추를 유리 캡슐 하나로 잇는다. 이름 있는 묶음(group)이고, 단추는 모두 Tab 순서에 남는다. */
export function ButtonGroup({ label, orientation = 'horizontal', glass = true, ref, ...props }: ButtonGroupProps): ReactElement {
  const options = useMemo(() => (typeof glass === 'object' ? glass : {}), [glass])
  const local = useGlass<HTMLDivElement>(options)
  const merged = useMergedRef(ref, local)
  return (
    <>
      <Tokens />
      <Style name="button-group" css={CSS} />
      <div role="group" aria-label={label} {...props} data-tobi="button-group" data-orientation={orientation} ref={glass ? merged : ref} />
    </>
  )
}
