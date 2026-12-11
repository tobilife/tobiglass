/**
 * 토스트 한 장의 상자와 유리. `<tobi-toaster>`와 React `Toaster`가 함께 쓴다.
 * 짙은 유리에 흰 글자: 어떤 배경 위에 떠도 읽힌다.
 */
export const TOAST_BOX =
  'pointer-events:auto;box-sizing:border-box;padding:14px 14px 14px 16px;border-radius:var(--toast-radius,22px);color:var(--toast-color,#fff);--glass-tint:var(--toast-tint,rgb(30 30 40/.55));--glass-blur:12;--glass-bevel:12;--glass-depth:20;--glass-shadow:0 14px 40px -12px rgb(0 0 0/.5),0 1px 3px rgb(0 0 0/.2)'

/** 들어오기 전과 나간 뒤의 모습. */
export const TOAST_AWAY = 'opacity:0;translate:0 16px;scale:.96'

export const TOAST_MOVE = 'opacity .2s ease-out,translate .32s cubic-bezier(.2,1.3,.4,1),scale .32s cubic-bezier(.2,1.3,.4,1)'

/** 종류를 알리는 점의 색. `sel`은 토스트 선택자. */
export const toastDots = (sel: string): string =>
  `${sel} .dot{width:8px;height:8px;border-radius:50%;background:var(--toast-accent,rgb(255 255 255/.7))}${sel}[data-type=success] .dot{background:#34c759}${sel}[data-type=error] .dot{background:#ff453a}${sel}[data-type=warning] .dot{background:#ffd60a}${sel}[data-type=info] .dot{background:#64d2ff}`
