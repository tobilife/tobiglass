// 컴포넌트 문서 페이지(_site/components/)와 shadcn 레지스트리(_site/r/)를 만든다. build-site.mjs가 부른다.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

import { build } from 'esbuild'

import { COMPONENTS } from './components.mjs'
import { ROOT, SITE } from './templates.mjs'

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// 설명 글의 `코드`만 <code>로: 나머지는 이스케이프된 그대로
const prose = (s) => esc(s).replace(/`([^`]+)`/g, (_, code) => `<code>${code}</code>`)

/** 데모가 쓰는 페이지 CSS: 버튼은 일부러 꾸밈이 없으니(className으로 꾸민다) 템플릿의 .btn을 그대로 둔다. */
export const DEMO_CSS = `.btn{appearance:none;border:0;font:inherit;font-weight:600;font-size:15px;line-height:1;color:var(--tobi-ink);height:46px;padding:0 22px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;--glass-tint:var(--tobi-tint);--glass-bevel:12;--glass-depth:22;--glass-blur:4;--glass-shadow:inset 0 0 0 1px var(--tobi-line),0 8px 22px -10px rgb(0 0 0/.35)}
.btn.primary{color:#fff;--glass-tint:color-mix(in srgb,var(--tobi-accent) 82%,transparent)}
.row{display:flex;flex-wrap:wrap;align-items:center;gap:12px}
.stack{display:grid;gap:14px;justify-items:start}`

const PAGE_CSS = `*{box-sizing:border-box}
:root{color-scheme:light dark;--ink:light-dark(#111113,#f4f4f5);--soft:light-dark(#5c5c66,#a1a1aa);--tint:light-dark(#fff,#131316);--line:light-dark(#e6e6ea,#232327);--accent:light-dark(#0a66ff,#4da3ff);--bg:light-dark(#fafafa,#0a0a0b);--chip:light-dark(#f0f0f3,#1c1c20)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
html,body{overflow-x:clip}
body{margin:0;min-height:100vh;font:15px/1.55 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--ink);background:var(--bg)}
header,main,footer{width:min(980px,calc(100% - 32px));margin:0 auto}
header{padding:32px 0 8px;display:grid;gap:14px}
h1{margin:0;font-size:clamp(30px,5vw,44px);letter-spacing:-.03em;line-height:1.05}
h2{margin:36px 0 12px;font-size:20px;letter-spacing:-.01em}
p{margin:0}
.muted{color:var(--soft)}
a{color:var(--accent);font-weight:600}
.bar{display:flex;justify-content:space-between;align-items:center;gap:12px}
.links{display:flex;gap:16px;align-items:center;flex-wrap:wrap}
.icon-btn{appearance:none;border:1px solid var(--line);background:var(--tint);color:var(--ink);width:36px;height:36px;border-radius:10px;cursor:pointer;display:grid;place-items:center;padding:0;font-size:19px;line-height:1}
pre{margin:0;padding:14px 16px;border-radius:14px;background:var(--tint);border:1px solid var(--line);overflow-x:auto;font:13px/1.55 ui-monospace,SFMono-Regular,Menlo,monospace}
code{font:13px ui-monospace,SFMono-Regular,Menlo,monospace;background:var(--chip);padding:1px 5px;border-radius:6px}
pre code{background:none;padding:0}
.stage{position:relative;display:grid;place-items:center;min-height:320px;padding:40px 20px;border-radius:24px;overflow:hidden;background:radial-gradient(60% 80% at 15% 20%,light-dark(#ffb199,#7a2a4a) 0,transparent 60%),radial-gradient(50% 70% at 85% 30%,light-dark(#8ec5ff,#1d3f8a) 0,transparent 60%),radial-gradient(60% 70% at 50% 100%,light-dark(#c9b6ff,#3b1f6e) 0,transparent 65%),light-dark(#f4efe9,#0e0f16)}
.stage>div{max-width:100%}
.cols{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))}
.cols ul{margin:8px 0 0;padding-left:20px;display:grid;gap:4px}
table{width:100%;border-collapse:collapse;font-size:14px}
th,td{text-align:left;vertical-align:top;padding:10px 8px;border-bottom:1px solid var(--line)}
th{color:var(--soft);font-weight:600}
td:first-child{white-space:nowrap}
.copy{display:grid;gap:8px}
.grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr));padding:12px 0 40px}
.grid a{display:grid;gap:6px;padding:18px;border:1px solid var(--line);border-radius:18px;background:var(--tint);color:var(--ink);text-decoration:none;font-weight:400}
.grid a:hover{border-color:var(--accent)}
.grid strong{font-size:17px}
details summary{cursor:pointer;color:var(--soft);font-weight:600;margin:10px 0}
:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
footer{margin:48px auto 40px;color:var(--soft);font-size:13px}
@media (max-width:560px){td:first-child{white-space:normal}}`

// 저장된 테마를 먼저 적용해 깜빡임을 막는다 (다른 사이트 페이지와 같은 키)
const THEME_EARLY = `try { const t = localStorage.getItem('tobiglass-theme'); if (t) document.documentElement.dataset.theme = t } catch {}`
const THEME_SWITCH = `document.getElementById('theme').addEventListener('click', () => {
  const root = document.documentElement
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
  root.dataset.theme = dark ? 'light' : 'dark'
  try { localStorage.setItem('tobiglass-theme', root.dataset.theme) } catch {}
})`

const page = ({ title, description, up, body, script = '' }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<style>
${PAGE_CSS}
${DEMO_CSS}
</style>
<script>${THEME_EARLY}</script>
</head>
<body>
<header>
  <div class="bar"><div class="links"><a href="${up}">← tobiGlass</a><a href="${up}components/">Components</a><a href="${up}templates/">Templates</a><a href="${up}icons/">Icons</a></div><button class="icon-btn" id="theme" type="button" aria-label="Switch theme">◐</button></div>
${body}
<footer>MIT licensed. <a href="https://github.com/tobilife/tobiglass">GitHub</a> · <a href="${up}llms.txt">llms.txt</a></footer>
<script>${THEME_SWITCH}</script>
${script}
</body>
</html>
`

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
    const install = `npm install ${deps(c).join(' ')}`
    const shadcn = `npx shadcn@latest add ${SITE}/r/${c.name}.json`
    mkdirSync(out + `components/${c.name}`, { recursive: true })
    writeFileSync(
      out + `components/${c.name}/index.html`,
      page({
        title: `${c.title} · tobiGlass React`,
        description: c.summary,
        up: '../../',
        body: `  <h1>${esc(c.title)}</h1>
  <p class="muted">${prose(c.summary)}</p>
</header>
<main>
  <div class="stage" aria-label="Live example"><div id="demo"></div></div>
  <h2>Code</h2>
  <pre><code>${esc(source.trim())}</code></pre>
  <details><summary>The page CSS the example uses</summary><pre><code>${esc(DEMO_CSS)}</code></pre></details>
  <h2>Install</h2>
  <div class="copy">
    <p class="muted">From npm${c.sdk ? ' (React 19 and UI SDK are peer dependencies)' : ''}:</p>
    <pre><code>${esc(install)}</code></pre>
    <p class="muted">Or with the shadcn CLI, which adds <code>components/ui/${fileName(c)}</code>:</p>
    <pre><code>${esc(shadcn)}</code></pre>
    <pre><code>${esc(usage(c))}</code></pre>
  </div>
  <div class="cols">
    <section><h2>Use it for</h2><ul>${c.useFor.map((x) => `<li>${prose(x)}</li>`).join('')}</ul></section>
    <section><h2>Not for</h2><ul>${c.notFor.map((x) => `<li>${prose(x)}</li>`).join('')}</ul></section>
  </div>
  <h2>Props</h2>
  <table><thead><tr><th>Prop</th><th>Type</th><th>What it does</th></tr></thead><tbody>${c.props.map(([name, type, text]) => `<tr><td><code>${esc(name)}</code></td><td><code>${esc(type)}</code></td><td>${prose(text)}</td></tr>`).join('')}</tbody></table>
  <p class="muted" style="margin-top:14px">${c.sdk ? `Behaviour (roles, keyboard, focus, form value) comes from <a href="https://github.com/vercel-labs/ui">UI SDK</a> ${esc(c.sdk)}; every prop it takes passes through.` : 'It has no behaviour of its own, so it needs no UI SDK.'} Glass respects reduced transparency and forced colours; motion respects reduced motion.</p>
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
      body: `  <h1>React components</h1>
  <p class="muted">Glass components for React 19. Behaviour comes from <a href="https://github.com/vercel-labs/ui">UI SDK</a>; the look comes from the tobiglass templates. One import per component, so a page loads only what it uses.</p>
  <pre><code>${esc('npm install tobiglass @ui-sdk/react @ui-sdk/core')}</code></pre>
</header>
<main>
  <div class="grid">${COMPONENTS.map((c) => `<a href="${c.name}/"><strong>${esc(c.title)}</strong><span class="muted">${prose(c.summary)}</span></a>`).join('')}</div>
</main>`,
    }),
  )
  return COMPONENTS
}
