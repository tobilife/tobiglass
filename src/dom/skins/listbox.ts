import { maskIcon } from './mask'
import { CHECK } from './popup'

/**
 * 늘 보이는 고르기 목록의 CSS. 항목은 페이지의 자식(그룹 안 깊이도)이라 그림자 DOM이 아닌 페이지 쪽 문법이다: `&`가 목록의 선택자.
 * `<tobi-listbox>`는 `&`를 `tobi-listbox`로, React의 `Listbox`는 `[data-tobi=listbox]`로 바꿔 쓸 수 있다.
 * 상태는 ARIA로 읽는다 (`aria-selected`, `aria-disabled`): 커스텀 요소와 UI SDK가 모두 단다. 템플릿 199의 줄과 같다:
 * 기본은 오목한 우물(글을 읽기 쉽게), `data-glass`면 메뉴와 같은 유리판. 줄은 44pt 높이, 고른 줄은 옅은 강조색 바탕과 글 끝 쪽 체크.
 * 초점 링은 줄 안쪽에 그린다 (우물의 `overflow`가 자르지 않게).
 */
export const LISTBOX_CSS = `&{box-sizing:border-box;display:flex;flex-direction:column;gap:2px;min-width:200px;max-height:var(--listbox-max-height,320px);overflow:auto;padding:6px;border-radius:var(--listbox-radius,18px);border:1px solid var(--tobi-edge);background-color:var(--tobi-well);color:var(--tobi-ink);font-size:15px}
&[hidden]{display:none}
&[data-glass]{border-color:transparent;--glass-tint:var(--tobi-panel);--glass-blur:12;--glass-bevel:12;--glass-depth:18;--glass-shadow:inset 0 0 0 1px var(--tobi-line),0 16px 40px -20px rgb(0 0 0/.45);background-color:var(--glass-tint)}
&[aria-orientation=horizontal]{flex-direction:row}
&[aria-disabled=true]{opacity:.55}
& [role=group]{display:flex;flex-direction:column;gap:2px}
& [role=option]{box-sizing:border-box;display:flex;align-items:center;gap:12px;min-height:44px;padding:0 12px;border-radius:12px;outline:none;cursor:default;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;transition:background-color var(--tobi-dur-1,.15s)}&:not([data-ready]) [role=option],&:not([data-ready]) [role=option]::after{transition:none}
& [role=option]:is(:hover,[data-highlighted]){background:color-mix(in srgb,var(--tobi-ink) 7%,transparent)}
& [role=option][aria-selected=true]{background:color-mix(in srgb,var(--tobi-accent) 16%,transparent);font-weight:600}
& [role=option]:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:-2px}
& [role=option]:is([aria-disabled=true],[data-disabled]){opacity:.45;cursor:not-allowed}
& [role=option]::after{content:"";flex:none;width:18px;height:18px;margin-inline-start:auto;background:var(--tobi-accent);mask:${maskIcon(CHECK)};scale:0;transition:scale var(--tobi-dur-2,.2s) var(--tobi-ease-spring,cubic-bezier(.3,1.6,.5,1))}
& [role=option][aria-selected=true]::after{scale:1}
& [data-group-label]{padding:8px 12px 4px;font-size:13px;font-weight:600;color:var(--tobi-soft)}
& [role=separator]{flex:none;height:1px;margin:6px 8px;background:var(--tobi-edge)}
@media (prefers-reduced-motion:reduce){& [role=option],& [role=option]::after{transition:none}}
@media (prefers-reduced-transparency:reduce){&{background-color:Canvas}}
@media (forced-colors:active){&{border-color:CanvasText}& [role=option][aria-selected=true]{background:Highlight;color:HighlightText;forced-color-adjust:none}& [role=option]::after{background:currentColor}& [role=option]:focus-visible{outline-color:Highlight}}`
