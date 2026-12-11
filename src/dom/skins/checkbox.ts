import type { GlassOptions } from '../glass'

export const CHECKBOX_GLASS: Partial<GlassOptions> = { bevel: 6, depth: 10, blur: 2, specular: 0.5, fallbackBlur: 4 }

/** 체크 표시와 '일부 선택' 줄. 상태 속성만 보고 CSS로 그린다. */
export const CHECKBOX_MARK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="check" pathLength="1" d="M6.5 12.5l3.6 3.6 7.4-8"/><path class="dash" pathLength="1" d="M7 12h10"/></svg>`

/** 체크박스의 CSS (`css.ts`의 문법). 안에는 유리 `.box`와 표시 `svg`. */
export const CHECKBOX_CSS = `&{display:inline-block;position:relative;box-sizing:border-box;width:var(--checkbox-size,24px);height:var(--checkbox-size,24px);cursor:pointer;vertical-align:middle;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;border-radius:var(--checkbox-radius,8px)}
&([hidden]){display:none}
&([disabled]){opacity:.45;cursor:not-allowed}
&(:focus-visible){outline:2px solid var(--checkbox-ring,Highlight);outline-offset:2px}
& .box{position:absolute;inset:0;border-radius:inherit;transition:scale var(--tobi-dur-2,.18s) var(--tobi-ease-spring,cubic-bezier(.3,1.6,.5,1));--glass-tint:var(--checkbox-off,rgb(255 255 255/.16));--glass-shadow:inset 0 0 0 1px rgb(255 255 255/.28),0 1px 3px rgb(0 0 0/.18)}
&(:active:not([disabled])) .box{scale:.9}
&([checked]) .box,&([indeterminate]) .box{--glass-tint:var(--checkbox-on,#0a84ff)}
& svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;fill:none;stroke:var(--checkbox-mark,#fff);stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
& path{stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset var(--tobi-dur-2,.22s) var(--tobi-ease-out,ease-out)}
&([checked]:not([indeterminate])) .check,&([indeterminate]) .dash{stroke-dashoffset:0}
@media (prefers-reduced-motion:reduce){& .box,& path{transition:none}}
@media (forced-colors:active){& .box{background:Canvas!important;border:1px solid CanvasText}&([checked]) .box,&([indeterminate]) .box{background:Highlight!important}& svg{stroke:HighlightText}}`
