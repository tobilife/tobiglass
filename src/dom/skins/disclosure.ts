import { maskIcon } from './mask'

/** 펼침 줄 앞의 꺾쇠: 글 끝 쪽(›)을 보다가 열리면 아래로 돈다. React의 `Disclosure`와 같은 모양. */
export const CHEVRON = 'M9 6l6 6-6 6'

/**
 * 보이고 숨기는 단락의 CSS (페이지 쪽 문법: `&`가 바깥 요소의 선택자). 네이티브 `<details>`·`<summary>`를 꾸민다:
 * `<summary>`는 44pt 높이의 줄이고 앞에 꺾쇠, 내용은 꺾쇠 뒤 글 줄에 맞춰 들여 쓴다.
 * 오른쪽에서 왼쪽 쓰기에서는 꺾쇠가 거울처럼 뒤집혀(‹) 반대로 돈다. 높이가 자라는 움직임은 요소가 Web Animations로 그린다:
 * 그동안 `<details>`에 `data-moving`(`open`, `close`)이 붙고, 닫힐 때는 꺾쇠가 바로 돌아간다.
 * 페이지가 제 표시(예: 끝의 +)를 그리면 `--disclosure-marker:none`으로 꺾쇠를 뺀다.
 * `<tobi-disclosure>`는 `&`를 `tobi-disclosure`로 바꿔 쓴다.
 */
export const DISCLOSURE_CSS = `&{display:grid;gap:4px;min-width:0;color:var(--tobi-ink)}
&>details{box-sizing:border-box;min-width:0}
&>details[data-moving]{overflow:hidden}
&>details>summary{box-sizing:border-box;display:flex;align-items:center;gap:10px;min-height:44px;padding:10px 12px;border-radius:12px;list-style:none;font-size:16px;font-weight:600;text-align:start;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color var(--tobi-dur-1,.15s)}
&>details>summary::-webkit-details-marker{display:none}
&>details>summary:hover{background:color-mix(in srgb,var(--tobi-ink) 7%,transparent)}
&>details>summary:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px}
&>details>summary::before{content:var(--disclosure-marker,"");flex:none;width:20px;height:20px;background:var(--tobi-soft);mask:${maskIcon(CHEVRON)};transition:rotate var(--tobi-dur-2,.25s) cubic-bezier(.3,1.3,.5,1)}
&>details[open]:not([data-moving=close])>summary::before{rotate:90deg}
&>details>summary:dir(rtl)::before{scale:-1 1}
&>details[open]:not([data-moving=close])>summary:dir(rtl)::before{rotate:-90deg}
&>details>:not(summary){margin-block:4px 12px;margin-inline:42px 12px;color:var(--tobi-soft);font-size:15px;line-height:1.55}
@media (prefers-reduced-motion:reduce){&>details>summary,&>details>summary::before{transition:none}}
@media (forced-colors:active){&>details>summary:focus-visible{outline-color:Highlight}&>details>summary::before{forced-color-adjust:none;background:CanvasText}}`
