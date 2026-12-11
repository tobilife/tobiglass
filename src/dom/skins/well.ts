/** 글자 입력 칸(`input`, `textarea`)의 오목한 우물 모양 (`css.ts`의 문법). 유리는 쓰지 않는다: 글자를 읽기 쉬워야 한다. */
export const WELL_CSS = `&{box-sizing:border-box;width:100%;margin:0;font:inherit;font-size:16px;font-weight:400;line-height:1.4;color:var(--tobi-ink);padding:11px 14px;border-radius:var(--field-radius,14px);border:1px solid var(--tobi-edge);background:var(--tobi-well);outline:none;transition:border-color var(--tobi-dur-1,.15s),box-shadow var(--tobi-dur-1,.15s)}
&::placeholder{color:var(--tobi-soft);opacity:1}
&(:focus-visible){border-color:var(--tobi-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--tobi-accent) 30%,transparent)}
&([aria-invalid=true]){border-color:var(--tobi-danger)}
&(:disabled){opacity:.55;cursor:not-allowed}
@media (prefers-reduced-motion:reduce){&{transition:none}}
@media (forced-colors:active){&{border-color:CanvasText}&(:focus-visible){outline:2px solid Highlight}}`
