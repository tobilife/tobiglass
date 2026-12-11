import type { ReactElement } from 'react'

// Alert와 Banner가 함께 쓰는 것: 색조 아이콘, 닫기 아이콘, 화면에서만 숨기는 글자

/** 알림의 색조. 색만으로 나누지 않게 아이콘 모양도 다르다. */
export type Tone = 'info' | 'success' | 'warning' | 'danger'

/** 색조 하나에 쓰는 색 변수(--_c)를 정한다. `root`는 컴포넌트 선택자. */
export const toneCss = (root: string): string =>
  `${root}{--_c:var(--tobi-accent)}${root}[data-tone=success]{--_c:var(--tobi-success)}${root}[data-tone=warning]{--_c:var(--tobi-warning)}${root}[data-tone=danger]{--_c:var(--tobi-danger)}`

// 정보는 i, 성공은 체크, 경고는 세모, 위험은 팔각형: 색을 못 봐도 모양으로 구분된다
const PATHS: Record<Tone, string> = {
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01',
  success: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12.5l2.8 2.8L16 9.8',
  warning: 'M12 3.5 2.5 20h19zM12 10v4.5M12 17.2h.01',
  danger: 'M8.3 3h7.4L21 8.3v7.4L15.7 21H8.3L3 15.7V8.3zM12 7.5v5.5M12 16.5h.01',
}

const ICON = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export const ToneIcon = ({ tone }: { tone: Tone }): ReactElement => (
  <svg {...ICON}>
    <path d={PATHS[tone]} />
  </svg>
)

export const CloseIcon = (): ReactElement => (
  <svg {...ICON} strokeWidth={2.4}>
    <path d="M7 7l10 10M17 7 7 17" />
  </svg>
)

/** 닫기 단추 모양: 44pt 누름 영역 안의 28px 원 */
export const dismissCss = (button: string): string =>
  `${button}{appearance:none;position:relative;flex:none;display:grid;place-items:center;width:28px;height:28px;margin:-2px -4px -2px 0;margin-inline:0 -4px;padding:0;border:0;border-radius:999px;background:none;font:inherit;color:var(--tobi-soft);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color .15s,color .15s}${button}::before{content:"";position:absolute;inset:-8px}${button}:hover{background:color-mix(in srgb,var(--tobi-ink) 9%,transparent);color:var(--tobi-ink)}${button}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px}${button} svg{width:16px;height:16px}@media (prefers-reduced-motion:reduce){${button}{transition:none}}@media (forced-colors:active){${button}{color:ButtonText}}`

/** 화면에서만 숨긴다: 읽는 프로그램은 읽는다 */
export const SR_CSS = '[data-tobi=sr]{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}'
