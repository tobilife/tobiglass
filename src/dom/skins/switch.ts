/** 스위치의 CSS (`css.ts`의 문법). 안에는 `.track`과 `.thumb`. 손잡이 위치는 `--_p`(0~1), 부푼 정도는 `--_a`. */
export const SWITCH_CSS = `&{display:inline-block;position:relative;box-sizing:border-box;width:var(--switch-width,64px);height:var(--switch-height,28px);border-radius:999px;cursor:pointer;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;vertical-align:middle;--_p:0;--_a:0;--_thumb:calc(var(--switch-height,28px)*1.36)}
&([hidden]){display:none}
&([disabled]){opacity:.45;cursor:not-allowed}
&(:focus-visible){outline:2px solid var(--switch-ring,Highlight);outline-offset:2px}
& .track{position:absolute;inset:0;border-radius:inherit;background:color-mix(in srgb,var(--switch-on,#34c759) clamp(0%,calc(var(--_p)*100%),100%),var(--switch-off,rgb(120 120 128/.36)));box-shadow:inset 0 0 0 .5px rgb(0 0 0/.06)}
& .thumb{position:absolute;box-sizing:border-box;top:2px;bottom:2px;width:var(--_thumb);left:calc(2px + var(--_p)*(100% - var(--_thumb) - 4px));border-radius:999px;scale:calc(1 + var(--_a)*.36);--glass-tint:rgb(255 255 255/calc(1 - var(--_a)*.94));--glass-shadow:0 1px 3px rgb(0 0 0/.22),0 4px 10px rgb(0 0 0/.14)}
@media (forced-colors:active){& .track{border:1px solid CanvasText;background:Canvas}&([checked]) .track{background:Highlight}& .thumb{background:CanvasText!important}}`
