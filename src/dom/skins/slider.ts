/** 슬라이더의 CSS (`css.ts`의 문법). 안에는 `.rail` 안의 `.fill`, 그리고 `.thumb`. 위치는 `--_f`(0~1), 부푼 정도는 `--_a`. */
export const SLIDER_CSS = `&{display:inline-block;position:relative;box-sizing:border-box;width:var(--slider-width,220px);height:28px;cursor:pointer;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;vertical-align:middle;border-radius:999px;--_f:0;--_a:0;--_thumb:38px}
&([hidden]){display:none}
&([disabled]){opacity:.45;cursor:not-allowed}
&(:focus-visible){outline:2px solid var(--slider-ring,Highlight);outline-offset:4px}
& .rail{position:absolute;left:0;right:0;top:50%;height:6px;margin-top:-3px;border-radius:999px;background:var(--slider-rail,rgb(120 120 128/.3));overflow:hidden}
& .fill{position:absolute;inset:0 auto 0 0;width:calc(var(--_f)*(100% - var(--_thumb)) + var(--_thumb)/2);background:var(--slider-fill,#0a84ff)}
&(:dir(rtl)) .fill{inset:0 0 0 auto}
& .thumb{position:absolute;box-sizing:border-box;top:2px;bottom:2px;width:var(--_thumb);inset-inline-start:calc(var(--_f)*(100% - var(--_thumb)));border-radius:999px;scale:calc(1 + var(--_a)*.34);--glass-tint:rgb(255 255 255/calc(1 - var(--_a)*.94));--glass-shadow:0 1px 3px rgb(0 0 0/.22),0 4px 10px rgb(0 0 0/.14)}
@media (forced-colors:active){& .rail{border:1px solid CanvasText}& .fill{background:Highlight}& .thumb{background:CanvasText!important}}`
