// 사이트를 _site/ 에 만든다: 데모, 템플릿 갤러리, 에이전트용 정적 API, llms.txt.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

import { LOCAL_SCRIPT, loadTemplates, prompt, ROOT, SITE, standalone } from './templates.mjs'
import { iconCatalog } from './icons.mjs'
import { withTopBar } from './site-chrome.mjs'
import { buildComponents } from './site-components.mjs'
import { staleThumbs, THUMBS } from './thumbs.mjs'

const out = ROOT + '_site/'
const templates = loadTemplates()
// 갤러리는 썸네일을 쓴다: 템플릿이 바뀌었는데 그림이 그대로면 멈춘다
const stale = staleThumbs(templates)
if (stale.length) throw new Error(`thumbnails out of date for ${stale.map((t) => t.id).join(', ')}: run npm run thumbs`)
const version = JSON.parse(readFileSync(ROOT + 'package.json', 'utf8')).version

rmSync(out, { recursive: true, force: true })
for (const dir of ['', 'templates', 'icons', 'themes', 'api/v1/t', 'api/v1/icons']) mkdirSync(out + dir, { recursive: true })
writeFileSync(out + '.nojekyll', '')
cpSync(ROOT + 'dist/tobiglass.global.js', out + 'tobiglass.global.js')
cpSync(ROOT + 'dist/tobiglass-icons.global.js', out + 'tobiglass-icons.global.js')
cpSync(ROOT + 'dist/tobiglass.webgl.global.js', out + 'tobiglass.webgl.global.js')
// 늦게 붙는 컨트롤: 전역 번들이 같은 폴더에서 찾는다 (src/elements/load.ts)
cpSync(ROOT + 'dist/tobiglass.controls.global.js', out + 'tobiglass.controls.global.js')

// React 컴포넌트: 문서 페이지마다 살아 있는 데모, 그리고 shadcn 레지스트리 (_site/r/)
const components = await buildComponents(out)

// 아이콘: 페이지, 검색용 목록, 아이콘마다 SVG 파일 (에이전트가 이름으로 바로 가져가게)
const icons = iconCatalog()
writeFileSync(out + 'icons/index.html', withTopBar(readFileSync(ROOT + 'site/icons.html', 'utf8'), 'icons/'))
writeFileSync(
  out + 'api/v1/icons.json',
  JSON.stringify({ lucide: icons.version, count: icons.icons.length, aliases: icons.aliases, icons: icons.icons.map(({ name, id, tags, set }) => ({ name, id, tags, set })) }),
)
for (const icon of icons.icons) {
  writeFileSync(
    out + `api/v1/icons/${icon.name}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${icon.body}</svg>\n`,
  )
}
// 디자인 스킬: 테마 그림과 목록, 그리고 스킬로 만든 예제 페이지 (예제는 저장소 dist 가 없으면 사이트 번들을 쓴다)
const DESIGN = ROOT + 'skills/tobiglass-design/'
const themeIndex = JSON.parse(readFileSync(DESIGN + 'references/themes/index.json', 'utf8')).themes
writeFileSync(out + 'themes/index.html', withTopBar(readFileSync(ROOT + 'site/themes.html', 'utf8'), 'themes/'))
for (const t of themeIndex) cpSync(DESIGN + `references/themes/${t.slug}.webp`, out + `themes/${t.slug}.webp`)
writeFileSync(
  out + 'api/v1/themes.json',
  JSON.stringify({ count: themeIndex.length, themes: themeIndex.map(({ name, slug, genre, scheme, material, keywords }) => ({ name, slug, genre, scheme, material, keywords, picture: `${SITE}/themes/${slug}.webp`, source: `https://github.com/tobilife/tobiglass/blob/main/skills/tobiglass-design/references/themes/${slug}.md` })) }),
)
cpSync(DESIGN + 'examples/tidal', out + 'themes/tidal', { recursive: true })
// 사이트에서는 예제가 사이트 루트의 번들을 바로 쓴다
writeFileSync(out + 'themes/tidal/index.html', readFileSync(DESIGN + 'examples/tidal/index.html', 'utf8').replace('`../../../../dist/${name}`', () => '`../../${name}`'))
cpSync(THUMBS, out + 'thumbs', { recursive: true, filter: (src) => !src.endsWith('manifest.json') })

const demo = readFileSync(ROOT + 'demo/index.html', 'utf8')
if (!demo.includes(LOCAL_SCRIPT)) throw new Error('demo/index.html must load ' + LOCAL_SCRIPT)
// 홈의 템플릿 수는 실제 개수로 쓴다
const COUNT = /(<span data-count id="template-count">)\d+(<\/span>)/
if (!COUNT.test(demo)) throw new Error('demo/index.html lost its template count')
// 컴포넌트 수도 실제 개수로 쓴다
const COMPONENT_COUNT = /(<[a-z]+ data-component-count>)\d+(<\/[a-z]+>)/g
if (!COMPONENT_COUNT.test(demo)) throw new Error('demo/index.html lost its component count')
writeFileSync(
  out + 'index.html',
  demo
    .replace(LOCAL_SCRIPT, () => '<script src="tobiglass.global.js"></script>')
    .replace(COUNT, (_, open, close) => open + templates.length + close)
    .replace(COMPONENT_COUNT, (_, open, close) => open + components.length + close),
)

for (const t of templates) {
  writeFileSync(out + 'templates/' + t.file, t.html.replace(LOCAL_SCRIPT, () => '<script src="../tobiglass.global.js"></script>'))
  writeFileSync(out + `api/v1/t/${t.id}.html`, standalone(t))
  writeFileSync(out + `api/v1/t/${t.id}.prompt.txt`, prompt(t))
}

const catalog = templates.map(({ html, file, ...meta }) => ({ ...meta, preview: `${SITE}/templates/${file}`, code: `${SITE}/api/v1/t/${meta.id}.html`, prompt: `${SITE}/api/v1/t/${meta.id}.prompt.txt` }))
writeFileSync(out + 'api/v1/catalog.json', JSON.stringify({ version, count: catalog.length, templates: catalog }, null, 2) + '\n')

// 갤러리: 목록만 싣고 코드와 프롬프트는 누를 때 api/ 에서 가져온다 (</script> 로 끊기지 않게 < 를 이스케이프)
const data = templates.map((t) => ({ id: t.id, title: t.title, category: t.category, summary: t.summary, tags: t.tags, file: t.file }))
const gallery = readFileSync(ROOT + 'site/gallery.html', 'utf8')
if (!gallery.includes('/*__DATA__*/[]')) throw new Error('site/gallery.html lost its data placeholder')
writeFileSync(out + 'templates/index.html', withTopBar(gallery, 'templates/').replace('/*__DATA__*/[]', () => JSON.stringify(data).replace(/</g, '\\u003c')))

writeFileSync(
  out + 'llms.txt',
  `# tobiglass

> Liquid glass for any framework. The browser compositor bends the live backdrop (Chromium); other engines get a frosted fallback. Zero runtime dependencies. Version ${version}.

Load: <script src="${SITE}/tobiglass.global.js"></script> (global TobiGlass), or import 'tobiglass/auto' and 'tobiglass/elements' from the package.

## Use
- Any element: add data-glass (and data-glass-press for a gel press). Options are CSS custom properties: --glass-bevel, --glass-depth, --glass-ior, --glass-profile (convex|circle|lip), --glass-dispersion, --glass-blur, --glass-saturate, --glass-brightness, --glass-specular, --glass-light, --glass-tint, --glass-shadow.
- Tailwind: @import "tobiglass/tailwind.css" (v4) or plugins: [tobiglass from 'tobiglass/tailwind'] (v3), then class="tobi-glass glass-depth-32 glass-tint-white/10" and tobi-press. Base styles are in @layer base, so bg-*/shadow-* utilities win. Do not use backdrop-* utilities on glass.
- Cost: at most 1.5 viewports of glass area filter at once (setGlassBudget(viewports)); while the page scrolls glass stops bending and bends again 0.25 s after (setGlassScrollPause(ms), 0 keeps it bending); keep glass surfaces to a few dozen per screen.
- Motion: data-reveal (up|down|left|right|scale|fade, data-reveal-delay ms), data-reveal-stagger="ms" on a parent, data-tilt="degrees", data-count on an element whose text holds a number, data-toast="text" for a toast on click. Reduced motion is respected automatically.
- Script: TobiGlass.attachGlass(el, options), .attachPress(el), .glassOf(el)?.refresh() after changing a --glass-* property, .toast(title, options).
- Icons: every Lucide icon plus ${icons.icons.filter((i) => i.set === 'tobiglass').length} tobiglass originals (${icons.icons.length} in all) in the tobiglass style; each entry in icons.json has set: lucide | tobiglass. import { ArrowRight, iconSvg, registerIcons } from 'tobiglass/icons' (tree-shaken), or <script src="${SITE}/tobiglass-icons.global.js"></script> then <tobi-icon name="arrow-right" variant="duo" size="20" label="…" tile>. List: ${SITE}/api/v1/icons.json, one file each: ${SITE}/api/v1/icons/<name>.svg. Browse: ${SITE}/icons/
- Designing a new page in this style: the tobiglass-design skill (npx skills add tobilife/tobiglass --skill tobiglass-design) deals a theme, draws the page shape and lints the page in a browser: https://github.com/tobilife/tobiglass/tree/main/skills/tobiglass-design. Themes: ${SITE}/api/v1/themes.json, browse: ${SITE}/themes/
- React (19+, behaviour from UI SDK): one entry per component, import { Toggle, ToggleGroup } from 'tobiglass/react/toggle'. Components: ${components.map((c) => c.name).join(', ')}. Docs with live examples: ${SITE}/components/. shadcn: npx shadcn@latest add ${SITE}/r/<name>.json (index: ${SITE}/r/registry.json).
- Elements: <tobi-switch>, <tobi-slider>, <tobi-segmented>, <tobi-checkbox>, <tobi-dialog>, <tobi-toaster>, and, loaded on demand from tobiglass.controls.global.js next to the global bundle, <tobi-radio-group> with <tobi-radio value>, <tobi-listbox> (rows with data-value, multiple, groups) and <tobi-disclosure> around <details>. Form-associated, keyboard and screen reader behaviour built in; await TobiGlass.loadControls() before reading the late ones' values at start-up.
- Rules: keep glass elements as siblings (glass inside glass only bends its parent's contents); do not re-implement the glass; keep native elements native.

## Templates
Catalog: ${SITE}/api/v1/catalog.json
${templates.map((t) => `- [${t.title}](${SITE}/api/v1/t/${t.id}.html): ${t.summary} Prompt: ${SITE}/api/v1/t/${t.id}.prompt.txt`).join('\n')}

## Docs
- [README](https://github.com/tobilife/tobiglass#readme)
- [React components](${SITE}/components/)
- [Gallery](${SITE}/templates/)
`,
)
console.log(`site: ${templates.length} templates, ${components.length} components, ${icons.icons.length} icons, ${themeIndex.length} themes → _site/`)
