import type { GlassOptions } from '../glass'

export const RADIO_GLASS: Partial<GlassOptions> = { bevel: 6, depth: 10, blur: 2, specular: 0.5, fallbackBlur: 4 }

/** 라디오 하나의 CSS (`css.ts`의 문법): 둥근 유리 `.box` 안의 점과 그 옆의 라벨. */
export const RADIO_CSS = `&{display:inline-flex;align-items:center;gap:10px;margin:0;padding:0;border:0;background:none;font:inherit;font-size:15px;color:var(--tobi-ink);text-align:start;cursor:pointer;-webkit-tap-highlight-color:transparent}
&([disabled]){opacity:.45;cursor:not-allowed}
&(:focus-visible){outline:none}
&(:focus-visible) .box{outline:2px solid var(--tobi-accent);outline-offset:2px}
& .box{position:relative;flex:none;width:var(--radio-size,22px);height:var(--radio-size,22px);border-radius:50%;transition:scale var(--tobi-dur-2,.18s) var(--tobi-ease-spring,cubic-bezier(.3,1.6,.5,1));--glass-tint:var(--radio-off,var(--tobi-well));--glass-shadow:inset 0 0 0 1px var(--tobi-edge),0 1px 3px rgb(0 0 0/.18)}
&(:active:not([disabled])) .box{scale:.9}
&([checked]) .box{--glass-tint:var(--radio-on,var(--tobi-accent))}
& .box::after{content:"";position:absolute;inset:0;margin:auto;width:40%;height:40%;border-radius:50%;background:var(--tobi-on-accent);scale:0;transition:scale var(--tobi-dur-2,.22s) var(--tobi-ease-spring,cubic-bezier(.3,1.6,.5,1))}
&([checked]) .box::after{scale:1}
@media (prefers-reduced-motion:reduce){& .box,& .box::after{transition:none}}
@media (forced-colors:active){& .box{background:Canvas!important;border:1px solid CanvasText}&([checked]) .box{background:Highlight!important}& .box::after{background:HighlightText}}`
