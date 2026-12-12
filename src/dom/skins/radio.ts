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

/**
 * 라디오 묶음의 배치 (`css.ts`의 문법): 세로 목록, `aria-orientation="horizontal"`이면 줄을 바꾸며 흐르는 가로 줄.
 * `<tobi-radio-group>`이 그림자 DOM에 쓰고, React의 `RadioGroup`도 `lightCss(RADIO_GROUP_CSS, 'radio-group')`로 같은 것을 쓸 수 있다.
 */
export const RADIO_GROUP_CSS = `&{display:grid;gap:12px;justify-items:start}
&([hidden]){display:none}
&([aria-orientation=horizontal]){display:flex;flex-wrap:wrap;gap:12px 20px}`

/** 꺼진 묶음(또는 꺼진 `<fieldset>`) 안의 라디오: 자기 `disabled` 없이 `aria-disabled`로만 꺼진다. */
export const RADIO_OFF_CSS = `&([aria-disabled=true]){opacity:.45;cursor:not-allowed}`
