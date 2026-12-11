// 사이트 페이지들이 함께 쓰는 위쪽 막대: 로고, 알약 하나에 든 링크, 테마 전환. 페이지의 --ink, --soft, --tint, --line, --bg 를 쓴다.
// 너비는 페이지가 --top-width 로 본문 단에 맞춘다. 홈(demo/index.html)은 같은 모양을 제 CSS로 그린다: 크기를 바꾸면 거기도 바꾼다.

const SUN =
  '<svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>'

const LINKS = [
  ['components/', 'Components'],
  ['templates/', 'Templates'],
  ['icons/', 'Icons'],
  ['themes/', 'Themes'],
  ['https://github.com/tobilife/tobiglass', 'GitHub'],
]

export const TOP_CSS = `.top{position:sticky;top:0;z-index:20;background:color-mix(in srgb,var(--bg) 82%,transparent);backdrop-filter:saturate(1.4) blur(14px);-webkit-backdrop-filter:saturate(1.4) blur(14px);border-bottom:1px solid color-mix(in srgb,var(--line) 70%,transparent)}
.top>div{width:var(--top-width,min(1180px,calc(100% - 32px)));margin:0 auto;height:60px;display:flex;align-items:center;gap:14px}
.mark{display:inline-flex;align-items:center;gap:9px;margin-right:auto;color:var(--ink);text-decoration:none;font-size:16px;font-weight:400;letter-spacing:-.02em}
.mark i{width:22px;height:22px;border-radius:8px;background:conic-gradient(from 210deg,#ff7a59,#ffc857,#5ad1ff,#7b6cff,#ff7a59);box-shadow:inset 0 0 0 1px rgb(255 255 255/.5),inset 0 6px 8px rgb(255 255 255/.45)}
.mark span{font-weight:350}.mark b{font-weight:650}
.top nav{display:flex;gap:2px;padding:4px;border:1px solid var(--line);background:var(--tint);border-radius:999px;min-width:0;overflow-x:auto;scrollbar-width:none}
.top nav::-webkit-scrollbar{display:none}
.top nav a{flex:none;color:var(--soft);text-decoration:none;font-weight:550;font-size:13.5px;padding:6px 12px;border-radius:999px;transition:color .12s,background-color .12s}
.top nav a:hover,.top nav a[aria-current]{color:var(--ink);background:color-mix(in srgb,var(--ink) 7%,var(--tint))}
.top nav a:focus-visible{outline:2px solid var(--accent,Highlight);outline-offset:-2px}
.top .icon-btn{appearance:none;border:1px solid var(--line);background:var(--tint);color:var(--ink);width:38px;height:38px;border-radius:999px;cursor:pointer;display:grid;place-items:center;padding:0;flex:none}
.top .icon-btn svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.top .icon-btn .sun{display:none}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]) .top .icon-btn .sun{display:block}:root:not([data-theme=light]) .top .icon-btn .moon{display:none}}
:root[data-theme=dark] .top .icon-btn .sun{display:block}:root[data-theme=dark] .top .icon-btn .moon{display:none}
@media (max-width:640px){.top{position:static}.top>div{height:auto;flex-wrap:wrap;gap:8px 10px;padding:10px 0}.top nav{order:3;flex:1 0 100%}.top nav a{flex:1 0 auto;text-align:center;padding:7px 6px;font-size:13px}.top nav a[href^="https"]{display:none}}
@media (prefers-reduced-motion:reduce){.top nav a{transition:none}}`

/** 위쪽 막대. `up`은 사이트 뿌리까지의 상대 경로, `current`는 지금 페이지의 링크 (`components/` …). */
export const topBar = (up, current) =>
  `<div class="top"><div><a class="mark" href="${up}" aria-label="tobiGlass home"><i aria-hidden="true"></i><span>tobi</span><b>Glass</b></a><nav aria-label="Site">${LINKS.map(([href, label]) => `<a href="${href.startsWith('https:') ? href : up + href}"${href === current ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav><button class="icon-btn" id="theme" type="button" aria-label="Switch theme">${SUN}</button></div></div>`

/** 정적 페이지(갤러리, 아이콘, 테마)의 옛 막대를 위쪽 막대로 바꾼다. 막대가 없으면 멈춘다. */
export function withTopBar(html, current) {
  const BAR = /<header>\s*<div class="bar">.*?id="theme"[^>]*>[^<]*<\/button><\/div>/s
  if (!BAR.test(html)) throw new Error(`no header bar to replace on the ${current} page`)
  return html.replace('</style>', () => TOP_CSS + '\n</style>').replace(BAR, () => topBar('../', current) + '\n<header>')
}
