// 컴포넌트 문서 페이지(_site/components/)와 shadcn 레지스트리(_site/r/)를 만든다. build-site.mjs가 부른다.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

import { build } from 'esbuild'

import { COMPONENTS, GROUPS, sdkModules } from './components.mjs'
import { TOP_CSS, topBar } from './site-chrome.mjs'
import { ROOT, SITE } from './templates.mjs'

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// 설명 글의 `코드`만 <code>로: 나머지는 이스케이프된 그대로
const prose = (s) => esc(s).replace(/`([^`]+)`/g, (_, code) => `<code>${code}</code>`)

/** 데모가 쓰는 페이지 CSS: 버튼은 일부러 꾸밈이 없으니(className으로 꾸민다) 템플릿의 .btn을 그대로 둔다. */
// 색 토큰은 스킨을 쓰는 컴포넌트가 있어야 페이지에 들어온다: Button 혼자인 페이지에서도 읽히게 대체값을 둔다.
// 주 버튼은 거의 불투명한 파랑: 밝은 바탕이 비쳐도 흰 글자가 4.5:1을 넘는다.
export const DEMO_CSS = `.btn{appearance:none;border:0;font:inherit;font-weight:600;font-size:15px;line-height:1;color:var(--tobi-ink,light-dark(#0b1020,#fff));height:46px;padding:0 22px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;--glass-tint:var(--tobi-tint,light-dark(rgb(255 255 255/.34),rgb(255 255 255/.09)));--glass-bevel:12;--glass-depth:22;--glass-blur:4;--glass-shadow:inset 0 0 0 1px var(--tobi-line,light-dark(rgb(255 255 255/.5),rgb(255 255 255/.16))),0 8px 22px -10px rgb(0 0 0/.35)}
.btn.primary{color:#fff;--glass-tint:rgb(0 90 232/.94)}
.row{display:flex;flex-wrap:wrap;align-items:center;gap:12px}
.stack{display:grid;gap:14px;justify-items:start}`

const PAGE_CSS = `*{box-sizing:border-box}
:root{color-scheme:light dark;--ink:light-dark(#0b0b0f,#f5f5f7);--soft:light-dark(#5d5d67,#a1a1aa);--tint:light-dark(#fff,#131316);--raise:light-dark(#f2f2f5,#1a1a1e);--line:light-dark(#e7e7ec,#232328);--accent:light-dark(#0a66ff,#4da3ff);--bg:light-dark(#fafafa,#09090b);--chip:light-dark(#f0f0f3,#1c1c20);--code:light-dark(#f4f4f6,#141417);--shadow:0 1px 2px rgb(0 0 0/.04),0 10px 30px -14px rgb(0 0 0/.18);--dur-1:.12s;--dur-2:.2s;--ease:cubic-bezier(.22,1,.36,1);--sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;--mono:ui-monospace,SFMono-Regular,Menlo,monospace}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
:root{--top-width:min(1040px,calc(100% - 32px))}
@media (prefers-reduced-motion:reduce){:root{--dur-1:0s;--dur-2:0s}}
html,body{overflow-x:clip}
header,main,footer{width:min(1040px,calc(100% - 32px));margin:0 auto}
body{margin:0;min-height:100vh;font:15px/1.6 var(--sans);color:var(--ink);background:var(--bg);-webkit-font-smoothing:antialiased}
header{padding:48px 0 12px;display:grid;gap:14px}
.crumb{font:600 11px/1 var(--sans);letter-spacing:.1em;text-transform:uppercase;color:var(--soft)}
.crumb a{color:inherit;text-decoration:none}.crumb a:hover{color:var(--ink)}
h1{margin:0;font-size:clamp(34px,5.6vw,56px);letter-spacing:-.045em;line-height:1}
h2{margin:44px 0 14px;font-size:22px;letter-spacing:-.025em}
p{margin:0}
.lede{font-size:clamp(16px,2vw,18px);color:var(--soft);max-width:60ch}
.muted{color:var(--soft)}
a{color:var(--accent);font-weight:600}
pre{margin:0;padding:16px 18px;border-radius:18px;background:var(--code);border:1px solid var(--line);overflow-x:auto;font:13px/1.65 var(--mono)}
code{font:13px var(--mono);background:var(--chip);padding:1px 5px;border-radius:6px}
pre code{background:none;padding:0}
.stage{position:relative;display:grid;place-items:center;min-height:340px;padding:44px 20px;border-radius:28px;overflow:hidden;border:1px solid var(--line);background:radial-gradient(55% 70% at 12% 15%,light-dark(#ffb199,#7a2a4a) 0,transparent 62%),radial-gradient(50% 65% at 88% 22%,light-dark(#8ec5ff,#1d3f8a) 0,transparent 62%),radial-gradient(45% 55% at 75% 95%,light-dark(#ffe29a,#4a3d10) 0,transparent 62%),radial-gradient(55% 65% at 30% 100%,light-dark(#c9b6ff,#3b1f6e) 0,transparent 65%),light-dark(#f4efe9,#0b0c12)}
.stage::before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(light-dark(rgb(11 11 15/.12),rgb(255 255 255/.12)) 1px,transparent 1.4px) 0 0/24px 24px;mask-image:radial-gradient(80% 80% at 50% 50%,#000 20%,transparent 80%);-webkit-mask-image:radial-gradient(80% 80% at 50% 50%,#000 20%,transparent 80%)}
.stage>div{position:relative;max-width:100%}
.cols{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))}
.cols section{border:1px solid var(--line);background:var(--tint);border-radius:22px;padding:4px 20px 18px}
.cols h2{margin:16px 0 4px;font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:var(--soft)}
.cols ul{margin:8px 0 0;padding-left:20px;display:grid;gap:4px}
.table{border:1px solid var(--line);border-radius:20px;background:var(--tint);overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:14px}
th,td{text-align:left;vertical-align:top;padding:12px 16px;border-top:1px solid var(--line)}
thead th{border-top:0;color:var(--soft);font:600 11px/1.4 var(--sans);letter-spacing:.1em;text-transform:uppercase}
td:first-child{white-space:nowrap}
/* 설치 명령: 라디오가 탭이다 (스크립트 없이 고르고, 키보드 화살표로 옮긴다) */
.pm{border:1px solid var(--line);border-radius:20px;background:var(--code);overflow:hidden}
.pm fieldset{min-width:0;margin:0;padding:6px;border:0;border-bottom:1px solid var(--line);display:flex;gap:2px;overflow-x:auto;scrollbar-width:none}
.pm legend{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.pm label{position:relative;flex:none;padding:6px 12px;border-radius:999px;font:600 13px/1 var(--sans);color:var(--soft);cursor:pointer;transition:color var(--dur-1),background-color var(--dur-1)}
.pm label:hover{color:var(--ink)}
.pm input{position:absolute;inset:0;margin:0;opacity:0;cursor:pointer}
.pm label:has(:checked){color:var(--ink);background:var(--tint);box-shadow:0 1px 3px rgb(0 0 0/.1),inset 0 0 0 1px var(--line)}
.pm label:has(:focus-visible){outline:2px solid var(--accent);outline-offset:1px}
.cmd{display:none;align-items:center;gap:10px;padding:10px 10px 10px 18px;font:13.5px var(--mono)}
.cmd code{background:none;padding:0;flex:1;overflow-x:auto;white-space:nowrap}
.copy-btn{appearance:none;border:1px solid var(--line);background:var(--tint);color:var(--soft);font:600 12px/1 var(--sans);height:30px;padding:0 12px;border-radius:999px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;flex:none;transition:color var(--dur-1),background-color var(--dur-1)}
.copy-btn:hover{color:var(--ink);background:var(--raise)}
.copy-btn svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.copy-btn[data-state=done]{color:light-dark(#1a7f37,#3fd17a)}
.codecard{border:1px solid var(--line);border-radius:20px;background:var(--code);overflow:hidden}
.codecard .bar{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 8px 8px 16px;border-bottom:1px solid var(--line);font:600 11px/1 var(--sans);letter-spacing:.1em;text-transform:uppercase;color:var(--soft)}
.codecard pre{border:0;border-radius:0;background:none}
/* 목록: 라디오로 거른다 (스크립트 없이, :has 로) */
.filters{min-width:0;margin:8px 0 0;padding:4px;border:1px solid var(--line);border-radius:999px;background:var(--tint);display:inline-flex;max-width:100%;gap:2px;overflow-x:auto;scrollbar-width:none}
.filters legend{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.filters label{position:relative;flex:none;display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border-radius:999px;font:600 13px/1 var(--sans);color:var(--soft);cursor:pointer;transition:color var(--dur-1),background-color var(--dur-1)}
.filters label small{font:600 11px/1 var(--mono);opacity:.7}
.filters label:hover{color:var(--ink)}
.filters input{position:absolute;inset:0;margin:0;opacity:0;cursor:pointer}
.filters label:has(:checked){color:var(--bg);background:var(--ink)}
.filters label:has(:focus-visible){outline:2px solid var(--accent);outline-offset:2px}
.grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));padding:20px 0 40px}
.grid a{position:relative;display:grid;align-content:start;gap:8px;padding:20px 20px 22px;border:1px solid var(--line);border-radius:24px;background:var(--tint);color:var(--ink);text-decoration:none;font-weight:400;box-shadow:var(--shadow);transition:translate var(--dur-2) var(--ease),border-color var(--dur-2)}
.grid a:hover{translate:0 -3px;border-color:color-mix(in srgb,var(--ink) 22%,var(--line))}
.grid a::after{content:"→";position:absolute;right:20px;top:18px;color:var(--soft);transition:translate var(--dur-2) var(--ease)}
.grid a:hover::after{translate:3px 0;color:var(--ink)}
@media (prefers-reduced-motion:no-preference){
.grid a{transition:translate .35s cubic-bezier(.3,1.5,.4,1),scale .35s cubic-bezier(.3,1.5,.4,1),opacity .3s,border-color var(--dur-2),box-shadow var(--dur-2)}
.grid a:hover{translate:0 -5px;box-shadow:0 22px 40px -24px rgb(0 0 0/.45)}
.grid a:active{scale:.98}
@starting-style{.grid a{opacity:0;scale:.94}}
.copy-btn,.filters label,.pm label{transition:color var(--dur-1),background-color var(--dur-1),scale .3s cubic-bezier(.3,1.6,.4,1)}
.copy-btn:active,.filters label:active,.pm label:active{scale:.93}
.copy-btn[data-state=done] svg{animation:pop .42s cubic-bezier(.3,1.6,.4,1)}
@keyframes pop{from{scale:.4;rotate:-20deg}}
}
.grid .group{font:600 11px/1 var(--sans);letter-spacing:.1em;text-transform:uppercase;color:var(--soft)}
.grid strong{font-size:18px;letter-spacing:-.02em}
details summary{cursor:pointer;color:var(--soft);font-weight:600;margin:12px 0}
:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
footer{margin:56px auto 40px;padding-top:24px;border-top:1px solid var(--line);color:var(--soft);font-size:13px}
@media (max-width:560px){td:first-child{white-space:normal}}`

// 저장된 테마를 먼저 적용해 깜빡임을 막는다 (다른 사이트 페이지와 같은 키)
const THEME_EARLY = `try { const t = localStorage.getItem('tobiglass-theme'); if (t) document.documentElement.dataset.theme = t } catch {}`
const THEME_SWITCH = `document.getElementById('theme').addEventListener('click', () => {
  const root = document.documentElement
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
  root.dataset.theme = dark ? 'light' : 'dark'
  try { localStorage.setItem('tobiglass-theme', root.dataset.theme) } catch {}
})`

// 복사 버튼: data-copy가 가리키는 글을 넣고, 결과를 버튼과 읽기 도구에 알린다
const COPY = `const copyStatus = document.getElementById('copy-status')
for (const button of document.querySelectorAll('[data-copy]')) {
  const label = button.querySelector('span')
  let timer = 0
  const say = (state, text) => {
    button.dataset.state = state
    label.textContent = text
    copyStatus.textContent = state === 'done' ? 'Copied to the clipboard' : 'Could not copy: select the text and copy it'
    clearTimeout(timer)
    timer = setTimeout(() => { delete button.dataset.state; label.textContent = 'Copy' }, 1600)
  }
  button.addEventListener('click', () => {
    const text = document.querySelector(button.dataset.copy).textContent
    label.textContent = 'Copying'
    navigator.clipboard?.writeText(text).then(() => say('done', 'Copied'), () => say('failed', 'Select it')) ?? say('failed', 'Select it')
  })
}`
const COPY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="3"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/></svg>'
const copyButton = (target, label = 'Copy') => `<button class="copy-btn" type="button" data-copy="${target}" aria-label="${esc(label)}">${COPY_ICON}<span>Copy</span></button>`

const page = ({ title, description, up, body, script = '' }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<style>
${TOP_CSS}
${PAGE_CSS}
${SELECT_CSS}
${FILTER_CSS}
${DEMO_CSS}
</style>
<script>${THEME_EARLY}</script>
</head>
<body>
${topBar(up, 'components/')}
<header>
${body}
<footer>MIT licensed. <a href="https://github.com/tobilife/tobiglass">GitHub</a> · <a href="${up}llms.txt">llms.txt</a></footer>
<p id="copy-status" role="status" aria-live="polite" style="position:fixed;left:-9999px"></p>
<script>${THEME_SWITCH}
${COPY}</script>
${script}
</body>
</html>
`

/** 패키지 관리자별 설치 명령: [값, 이름, 명령] */
const installs = (c) => [
  ['npm', 'npm', `npm install ${deps(c).join(' ')}`],
  ['pnpm', 'pnpm', `pnpm add ${deps(c).join(' ')}`],
  ['yarn', 'yarn', `yarn add ${deps(c).join(' ')}`],
  ['bun', 'bun', `bun add ${deps(c).join(' ')}`],
  ['shadcn', 'shadcn', `npx shadcn@latest add ${SITE}/r/${c.name}.json`],
]
const groupTitle = (group) => GROUPS.find(([id]) => id === group)?.[1] ?? group
// 고른 명령만 보이고, 고른 거르개에 든 타일만 보인다
const SELECT_CSS = ['npm', 'pnpm', 'yarn', 'bun', 'shadcn'].map((id) => `.pm:has([value=${id}]:checked) [data-pm=${id}]{display:flex}`).join('\n')
const FILTER_CSS = GROUPS.map(([id]) => `.filters:has([value=${id}]:checked)~.grid>a:not([data-group=${id}]){display:none}`).join('\n')

const usage = (c) => `import { ${c.exports.join(', ')} } from 'tobiglass/react/${c.name}'`
const deps = (c) => (c.sdk ? ['tobiglass', '@ui-sdk/react', '@ui-sdk/core'] : ['tobiglass'])
const fileName = (c) => `glass-${c.name}.tsx`

/** shadcn 레지스트리 항목: 컴포넌트는 패키지에 있고, 설치되는 파일은 그것을 다시 내보낸다. */
function registryItem(c) {
  return {
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name: c.name,
    type: 'registry:ui',
    title: `Glass ${c.title.toLowerCase()}`,
    description: c.summary,
    dependencies: deps(c),
    files: [
      {
        path: `registry/tobiglass/${fileName(c)}`,
        type: 'registry:ui',
        content: `// tobiglass ${c.title}: the component ships in the tobiglass package. Docs: ${SITE}/components/${c.name}/\n// Import from this file, or straight from 'tobiglass/react/${c.name}'.\nexport * from 'tobiglass/react/${c.name}'\n`,
      },
    ],
  }
}

/** 데모를 묶는다: tobiglass/react/<이름>은 소스로 잇고, React는 페이지끼리 나눠 쓰는 청크로. */
async function bundleDemos(outdir) {
  const alias = {
    name: 'tobiglass-source',
    setup(b) {
      b.onResolve({ filter: /^tobiglass\/react\/[a-z-]+$/ }, (args) => ({ path: `${ROOT}src/react/${args.path.slice('tobiglass/react/'.length)}.tsx` }))
      b.onResolve({ filter: /^demo:/ }, (args) => ({ path: args.path.slice(5), namespace: 'demo' }))
      b.onLoad({ filter: /.*/, namespace: 'demo' }, (args) => ({
        resolveDir: ROOT,
        loader: 'js',
        contents: `import { createElement } from 'react'\nimport { createRoot } from 'react-dom/client'\nimport Demo from ${JSON.stringify(`${ROOT}site/components/${args.path}.jsx`)}\ncreateRoot(document.getElementById('demo')).render(createElement(Demo))\n`,
      }))
    },
  }
  await build({
    entryPoints: Object.fromEntries(COMPONENTS.map((c) => [c.name, `demo:${c.name}`])),
    outdir,
    bundle: true,
    splitting: true,
    format: 'esm',
    minify: true,
    jsx: 'automatic',
    target: 'es2022',
    logLevel: 'error',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [alias],
  })
}

export async function buildComponents(out) {
  mkdirSync(out + 'components/js', { recursive: true })
  mkdirSync(out + 'r', { recursive: true })
  await bundleDemos(out + 'components/js')

  for (const c of COMPONENTS) {
    const source = readFileSync(`${ROOT}site/components/${c.name}.jsx`, 'utf8')
    mkdirSync(out + `components/${c.name}`, { recursive: true })
    writeFileSync(
      out + `components/${c.name}/index.html`,
      page({
        title: `${c.title} · tobiGlass React`,
        description: c.summary,
        up: '../../',
        body: `  <p class="crumb"><a href="../">Components</a> / ${esc(groupTitle(c.group))}</p>
  <h1>${esc(c.title)}</h1>
  <p class="lede">${prose(c.summary)}</p>${c.experimental ? `\n  <p class="muted"><strong>Experimental.</strong> UI SDK marks ${esc(c.title)} as experimental, so its props may change in a later UI SDK release.</p>` : ''}
</header>
<main>
  <div class="stage" aria-label="Live example"><div id="demo"></div></div>
  <h2>Install</h2>
  <div class="pm">
    <fieldset><legend>Package manager</legend>${installs(c).map(([id, label], i) => `<label>${esc(label)}<input type="radio" name="pm" value="${id}"${i ? '' : ' checked'}></label>`).join('')}</fieldset>
    ${installs(c).map(([id, , command]) => `<div class="cmd" data-pm="${id}"><code id="cmd-${id}">${esc(command)}</code>${copyButton('#cmd-' + id, 'Copy install command')}</div>`).join('\n    ')}
  </div>
  <p class="muted" style="margin-top:12px">${c.sdk ? 'React 19 and UI SDK are peer dependencies. ' : ''}The shadcn CLI adds <code>components/ui/${fileName(c)}</code>, which re-exports the component.</p>
  <h2>Usage</h2>
  <div class="codecard"><div class="bar">${esc(c.name)}.jsx${copyButton('#source', 'Copy the example')}</div><pre><code id="source">${esc(source.trim())}</code></pre></div>
  <details><summary>The page CSS the example uses</summary><pre><code>${esc(DEMO_CSS)}</code></pre></details>
  <pre style="margin-top:12px"><code>${esc(usage(c))}</code></pre>
  <div class="cols" style="margin-top:44px">
    <section><h2>Use it for</h2><ul>${c.useFor.map((x) => `<li>${prose(x)}</li>`).join('')}</ul></section>
    <section><h2>Not for</h2><ul>${c.notFor.map((x) => `<li>${prose(x)}</li>`).join('')}</ul></section>
  </div>
  <h2>Props</h2>
  <div class="table"><table><thead><tr><th>Prop</th><th>Type</th><th>What it does</th></tr></thead><tbody>${c.props.map(([name, type, text]) => `<tr><td><code>${esc(name)}</code></td><td><code>${esc(type)}</code></td><td>${prose(text)}</td></tr>`).join('')}</tbody></table></div>
  <p class="muted" style="margin-top:14px">${c.sdk ? `Behaviour (roles, keyboard, focus, form value) comes from <a href="https://github.com/vercel-labs/ui">UI SDK</a> ${esc(sdkModules(c).join(', '))}; every prop it takes passes through.` : 'It has no behaviour of its own, so it needs no UI SDK.'} Glass respects reduced transparency and forced colours; motion respects reduced motion.</p>
</main>`,
        script: `<script type="module" src="../js/${c.name}.js"></script>`,
      }),
    )
    writeFileSync(out + `r/${c.name}.json`, JSON.stringify(registryItem(c), null, 2) + '\n')
  }

  writeFileSync(
    out + 'r/registry.json',
    JSON.stringify(
      {
        $schema: 'https://ui.shadcn.com/schema/registry.json',
        name: 'tobiglass',
        homepage: `${SITE}/components/`,
        items: COMPONENTS.map((c) => {
          const { content, ...file } = registryItem(c).files[0]
          return { name: c.name, type: 'registry:ui', title: `Glass ${c.title.toLowerCase()}`, description: c.summary, dependencies: deps(c), files: [file] }
        }),
      },
      null,
      2,
    ) + '\n',
  )

  writeFileSync(
    out + 'components/index.html',
    page({
      title: 'tobiGlass React components',
      description: 'Liquid glass React components on UI SDK, drawn from the tobiglass templates.',
      up: '../',
      body: `  <p class="crumb">tobiGlass React</p>
  <h1>Components</h1>
  <p class="lede">Glass components for React 19. Behaviour comes from <a href="https://github.com/vercel-labs/ui">UI SDK</a>; the look comes from the tobiglass templates. One import per component, so a page loads only what it uses.</p>
  <div class="pm" style="margin-top:8px"><div class="cmd" style="display:flex"><code id="cmd-all">${esc('npm install tobiglass @ui-sdk/react @ui-sdk/core')}</code>${copyButton('#cmd-all', 'Copy install command')}</div></div>
</header>
<main>
  <fieldset class="filters"><legend>Show</legend><label>All <small>${COMPONENTS.length}</small><input type="radio" name="group" value="all" checked></label>${GROUPS.map(([id, title]) => `<label>${esc(title)} <small>${COMPONENTS.filter((c) => c.group === id).length}</small><input type="radio" name="group" value="${id}"></label>`).join('')}</fieldset>
  <div class="grid">${COMPONENTS.map((c) => `<a href="${c.name}/" data-group="${c.group}"><span class="group">${esc(groupTitle(c.group))}</span><strong>${esc(c.title)}${c.experimental ? ' <small>experimental</small>' : ''}</strong><span class="muted">${prose(c.summary)}</span></a>`).join('')}</div>
</main>`,
    }),
  )
  return COMPONENTS
}
