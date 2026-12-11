/**
 * 버튼 옆에 뜨는 유리판(메뉴, 팝오버, 셀렉트 목록)의 공용 모양. 템플릿 146(컨텍스트 메뉴)의 `.menu`.
 * UI SDK가 위치(`--transform-origin`, `--available-height`)를 정하고, 열고 닫힘은 `data-starting-style` / `data-ending-style`로 그린다: 버튼 쪽에서 살짝 넘치게 부풀어 나온다.
 */
export const POPUP_BOX =
  'box-sizing:border-box;margin:0;border:0;padding:6px;border-radius:20px;color:var(--tobi-ink);overflow:auto;max-height:var(--available-height);outline:none;--glass-tint:var(--popup-tint,var(--tobi-panel));--glass-blur:14;--glass-bevel:12;--glass-depth:20;--glass-shadow:inset 0 0 0 1px var(--tobi-line),0 24px 60px -16px rgb(0 0 0/.5);transform-origin:var(--transform-origin);transition:opacity .18s ease-out,scale .34s cubic-bezier(.2,1.35,.4,1)'

/** 열리기 전과 닫히는 중의 모습. */
export const POPUP_AWAY = 'opacity:0;scale:.88'

/** 목록 한 줄(메뉴 항목, 셀렉트 항목). `sel`은 항목 선택자들. */
export const popupItems = (sel: string): string =>
  `:is(${sel}){display:flex;align-items:center;gap:12px;min-height:40px;padding:0 12px;border-radius:12px;font-weight:550;outline:none;user-select:none;transition:background-color .12s}:is(${sel})[data-highlighted]{background:color-mix(in srgb,var(--tobi-ink) 9%,transparent)}:is(${sel})[data-disabled]{opacity:.45}@media (forced-colors:active){:is(${sel})[data-highlighted]{background:Highlight;color:HighlightText}}`

/** 줄 끝의 작은 체크 표시. */
export const CHECK = 'M5 12.5l4.5 4.5L19 7.5'
