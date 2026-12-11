/**
 * 다이얼로그 패널의 상자와 유리. `<tobi-dialog>`와 React `DialogContent`가 함께 쓴다.
 * 색(틴트, 글자)은 각자 정한다: 요소는 뒤 페이지 색을 물려받고, React는 토큰을 쓴다.
 */
export const DIALOG_BOX =
  'box-sizing:border-box;border:0;padding:var(--dialog-padding,28px);border-radius:var(--dialog-radius,32px);width:min(var(--dialog-width,440px),calc(100vw - 32px));max-height:calc(100dvh - 32px);overflow:auto;overscroll-behavior:contain;--glass-shadow:0 30px 80px -20px rgb(0 0 0/.55),0 2px 6px rgb(0 0 0/.2);--glass-blur:var(--dialog-blur,14);--glass-bevel:20;--glass-depth:34'

/** 닫혀 있을 때(들어오기 전, 나간 뒤)의 모습. */
export const DIALOG_AWAY = 'opacity:0;scale:.94;translate:0 12px'

/** 들고 나는 움직임: 살짝 튀어 오르며 커진다. */
export const DIALOG_MOVE = 'opacity .22s ease-out,scale .32s cubic-bezier(.2,1.3,.4,1),translate .32s cubic-bezier(.2,1.3,.4,1)'

/** 뒤를 가리는 막. */
export const DIALOG_SCRIM = 'var(--dialog-scrim,rgb(0 0 0/.35))'
