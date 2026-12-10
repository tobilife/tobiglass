#!/usr/bin/env node
// tobiglass-design lint: 바닥(Floor) 규칙을 소스에서 검사하고, --render 면 브라우저로 그려서 검사한다.
// FAIL 은 고쳐야 넘긴다. REFLEX 는 고치거나 스탬프에 `waive <id>: <이유>` 로 남긴다. NOTE 는 참고.
// 사용: node lint.mjs page.html [--render] [--stage hero] [--json]
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const args = process.argv.slice(2)
const file = args.find((a) => !a.startsWith('--'))
const has = (name) => args.includes(`--${name}`)
const stage = args.includes('--stage') ? args[args.indexOf('--stage') + 1] : 'page'

if (!file || !existsSync(file)) {
  console.error('usage: node lint.mjs <page.html> [--render] [--stage hero|page] [--json]')
  process.exit(2)
}

const html = readFileSync(file, 'utf8')
// 같은 폴더의 tokens.css, base.css, 그리고 <link> 로 부른 로컬 css 도 함께 읽는다
const css = [
  ...[...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]),
  ...[...html.matchAll(/<link[^>]+href="([^"]+\.css)"/gi)]
    .map((m) => resolve(dirname(file), m[1]))
    .filter((p) => existsSync(p))
    .map((p) => readFileSync(p, 'utf8')),
].join('\n')
const text = html
  .replace(/<(script|style|svg)[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&[a-z]+;/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()

const results = []
const add = (level, id, message) => results.push({ level, id, message })
const waived = new Set([...css.matchAll(/waive\s+([a-z0-9-]+)\s*:/gi)].map((m) => m[1].toLowerCase()))

// ── 바닥: 소스 ──────────────────────────────────────────────────────────────────

// F1 스탬프: CSS 첫 주석이 결정을 적는다
const firstComment = /^\s*\/\*([\s\S]*?)\*\//.exec(css)
if (!firstComment || !/tobiglass-design/.test(firstComment[1])) add('FAIL', 'stamp', 'The first thing in the CSS is the stamp: /* tobiglass-design · theme <slug> · shape <shape> · signature <…> */')

// F2 색과 글꼴은 :root 토큰으로만
const rootBlocks = [...css.matchAll(/:root[^{]*\{[^}]*\}/g)].map((m) => m[0]).join('\n')
const outside = css.replace(/:root[^{]*\{[^}]*\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '')
// 그림자·스크림에 쓰는 rgb() 알파는 허용한다: 색이 아니라 어둠의 양이다
const literalCount = (outside.match(/#[0-9a-f]{3,8}\b/gi) ?? []).length + (outside.match(/\b(hsla?|oklch|oklab|lab|lch)\(/gi) ?? []).length
if (literalCount > 0) add('FAIL', 'tokens', `${literalCount} literal colour(s) outside :root: every colour goes through a token`)
if (/font-family\s*:/i.test(outside.replace(/font-family\s*:\s*var\(/gi, ''))) add('FAIL', 'tokens', 'font-family outside :root must be var(--font-…)')

// 크기와 inherit 을 섞은 font 단축 속성은 통째로 버려진다
if (/font\s*:[^;}]*\d(px|rem|em|%)[^;}]*\sinherit\s*[;}]/i.test(css)) add('FAIL', 'tokens', 'Invalid font shorthand (a size with inherit is dropped): use font: inherit, then font-weight and font-size')

// F3 두 테마: light-dark() 와 data-theme 로 바꿀 수 있게
if (!/light-dark\(/.test(rootBlocks)) add('FAIL', 'themes', 'Colour tokens use light-dark(<light>, <dark>) so both themes exist')
if (!/:root\[data-theme=["']?dark/.test(css) || !/:root\[data-theme=["']?light/.test(css)) add('FAIL', 'themes', 'Add :root[data-theme=light]{color-scheme:light} and the dark one, so a switch can override the system')
if (/prefers-color-scheme/.test(css)) add('FAIL', 'themes', 'Never prefers-color-scheme for colours: color-scheme plus light-dark() already follows the system')

// F4 유리에는 굽힐 배경이 있어야 한다
const glassCount = (html.match(/\bdata-glass\b|class="[^"]*\btobi-glass\b|<tobi-(switch|slider|segmented|checkbox|dialog)\b/g) ?? []).length
if (glassCount && !/class="[^"]*\bscene\b/.test(html)) add('FAIL', 'scene', 'Glass needs a backdrop with sharp detail: add a .scene layer behind the content')
if (glassCount === 0) add('NOTE', 'glass', 'No glass on the page')
if (!/tobiglass(\.global)?\.js|from ['"]tobiglass/.test(html)) add('NOTE', 'library', 'The page does not load tobiglass (script tag or import)')

// F5 움직임: transition: all 금지, 레이아웃 속성 애니메이션 금지, 줄인 움직임 대응
if (/transition\s*:\s*all\b|transition-property\s*:\s*all\b/i.test(css)) add('FAIL', 'motion', 'Never transition: all')
const animatedLayout = [...css.matchAll(/transition\s*:([^;}]+)/gi)].map((m) => m[1]).filter((v) => /\b(width|height|top|left|right|bottom|margin|padding)\b/.test(v))
if (animatedLayout.length) add('FAIL', 'motion', `Animate transform and opacity, not layout: ${animatedLayout[0].trim()}`)
if (/@keyframes|transition\s*:|data-reveal|data-tilt/.test(html + css) && !/prefers-reduced-motion/.test(css + html)) add('FAIL', 'motion', 'Every animation needs a prefers-reduced-motion fallback')

// F6 가로 넘침
if (/100vw/.test(css)) add('FAIL', 'overflow', 'Never 100vw: it includes the scrollbar and overflows')
if (!/(html|body)[^{]*\{[^}]*overflow-x\s*:\s*clip/.test(css)) add('FAIL', 'overflow', 'html and body get overflow-x: clip')
if (/overflow-x\s*:\s*hidden/.test(css)) add('REFLEX', 'overflow-hidden', 'overflow-x: hidden makes a scroll container and breaks sticky: use clip')

// F7 초점
if (!/:focus-visible/.test(css)) add('FAIL', 'focus', 'Every interactive element shows :focus-visible')

// F8 흔한 기본값
if (/linear-gradient\([^)]*(#8b5cf6|#7c3aed|#a855f7|violet|purple)[^)]*(#3b82f6|#2563eb|#06b6d4|blue|cyan)/i.test(css)) add('FAIL', 'gradient', 'No purple-to-blue gradient')
if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(text)) add('FAIL', 'emoji', 'No emoji as icons or decoration: use <tobi-icon> or inline SVG')
if (/\b(unlock|elevate|seamless(ly)?|supercharge|revolutioni[sz]e|game-?changer|cutting-edge|next-level|empower)\b/i.test(text)) add('FAIL', 'voice', `Stock marketing words: ${text.match(/\b(unlock|elevate|seamless(ly)?|supercharge|revolutioni[sz]e|game-?changer|cutting-edge|next-level|empower)\b/i)[0]}`)
if (/background-clip\s*:\s*text/.test(css)) add('REFLEX', 'gradient-text', 'Gradient text is a reflex: earn it or waive it')

// F9 숫자와 인용은 사실이어야 한다
const figures = text.match(/\b\d[\d,.]*\s?(%|k\+|m\+|x\b|\+)/gi) ?? []
if (figures.length >= 3) add('REFLEX', 'figures', `${figures.length} headline-style figures (${figures.slice(0, 3).join(', ')}): each must be a real number the user gave, or waive with its source`)
if (/<blockquote|class="[^"]*testimonial/i.test(html)) add('REFLEX', 'quotes', 'A quote must be real and named; waive with its source')
if (/class="[^"]*\b(logos?|logo-wall|trusted-by)\b/i.test(html)) add('REFLEX', 'logos', 'A logo wall needs logos the user may use')

// 반사적인 구성
const eyebrows = (css.match(/text-transform\s*:\s*uppercase[^}]*letter-spacing|letter-spacing[^}]*text-transform\s*:\s*uppercase/gi) ?? []).length
if (eyebrows) add('REFLEX', 'eyebrow', 'Tracked uppercase labels: use sentence case a step smaller')
if (/(<(article|div)[^>]*class="[^"]*\b(feature|card)[^"]*"[^>]*>[\s\S]{0,400}?<svg[\s\S]*?){3}/i.test(html) && /grid-template-columns\s*:\s*repeat\(3/.test(css)) add('REFLEX', 'three-cards', 'Three icon cards in a row is the default feature section')
const words = text.split(' ').length
if (stage === 'hero' && words > 120) add('REFLEX', 'words', `${words} words in the hero stage`)
if (stage === 'page' && words > 900) add('REFLEX', 'words', `${words} words on the page: say less, show more`)

// ── 그려서 검사 ─────────────────────────────────────────────────────────────────

async function render() {
  let chromium
  for (const base of [process.cwd(), dirname(resolve(file))]) {
    try {
      const require = createRequire(pathToFileURL(resolve(base, 'noop.js')).href)
      const mod = await import(pathToFileURL(require.resolve('playwright')).href)
      chromium = mod.chromium ?? mod.default?.chromium
      if (chromium) break
    } catch {
      // 다음 위치에서 찾는다
    }
  }
  if (!chromium) {
    add('NOTE', 'render', 'Render checks skipped: install playwright (npm i -D playwright && npx playwright install chromium)')
    return
  }
  const browser = await chromium.launch()
  const url = pathToFileURL(resolve(file)).href
  try {
    // 여덟 폭에서 가로 넘침
    for (const width of [320, 375, 414, 768, 1024, 1280, 1440, 1920]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } })
      await page.goto(url, { waitUntil: 'load' })
      await page.waitForTimeout(300)
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      if (over > 0) add('FAIL', 'overflow', `${over}px sideways overflow at ${width}px`)
      if (width === 1920) {
        const wide = await page.evaluate(() => {
          const main = document.querySelector('main') ?? document.body
          return Math.max(...[...main.children].map((c) => c.getBoundingClientRect().width))
        })
        if (wide > 1600) add('REFLEX', 'container', `Content runs ${Math.round(wide)}px wide at 1920: cap the container`)
      }
      await page.close()
    }

    for (const theme of ['light', 'dark']) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, colorScheme: theme })
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto(url, { waitUntil: 'load' })
      await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme)
      await page.waitForTimeout(700)
      const facts = await page.evaluate(() => {
        // oklch·color-mix 등 어떤 색 문법이든 캔버스로 sRGB 로 바꿔서 잰다
        const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
        const lum = (c) => {
          if (!c) return null
          ctx.clearRect(0, 0, 1, 1)
          ctx.fillStyle = '#000'
          ctx.fillStyle = c
          ctx.fillRect(0, 0, 1, 1)
          const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => {
            const x = v / 255
            return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
          })
          return 0.2126 * r + 0.7152 * g + 0.0722 * b
        }
        const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
        const body = getComputedStyle(document.body)
        // 바탕이 투명하면 html 의 바탕을 본다. 둘 다 투명하면 (배경이 그림) 재지 않는다
        const opaque = (c) => c && !/rgba\([^)]*,\s*0\)$|transparent/.test(c)
        const ground = opaque(body.backgroundColor) ? body.backgroundColor : opaque(getComputedStyle(document.documentElement).backgroundColor) ? getComputedStyle(document.documentElement).backgroundColor : null
        const h1 = document.querySelector('h1')
        const action = [...document.querySelectorAll('main a, main button, header a, header button, a.btn, button')].find((e) => e.offsetWidth > 0 && /btn|primary|cta/i.test(e.className + ' ' + (e.getAttribute('data-glass-press') !== null ? 'btn' : '')))
        const nested = [...document.querySelectorAll('[data-tobiglass]')].filter((e) => e.parentElement?.closest('[data-tobiglass]')).length
        const live = document.querySelectorAll('[data-tobiglass]').length
        return {
          contrast: ground && lum(body.color) !== null && lum(ground) !== null ? ratio(lum(body.color), lum(ground)) : null,
          h1: h1 ? h1.getBoundingClientRect().bottom : null,
          action: action ? action.getBoundingClientRect().bottom : null,
          nested,
          live,
        }
      })
      if (errors.length) add('FAIL', 'errors', `${theme}: ${errors[0]}`)
      if (facts.contrast !== null && facts.contrast < 4.5) add('FAIL', 'contrast', `${theme}: body text contrast ${facts.contrast.toFixed(2)}:1 (needs 4.5)`)
      if (facts.h1 === null) add('FAIL', 'hero', 'No h1')
      else if (facts.h1 > 800) add('FAIL', 'hero', `${theme}: the headline ends ${Math.round(facts.h1)}px down; the hero's headline and action fit 1280×800`)
      if (facts.action !== null && facts.action > 800) add('REFLEX', 'hero-action', `${theme}: the first action sits below the first screen`)
      if (facts.nested && theme === 'light') add('REFLEX', 'nested-glass', `${facts.nested} glass element(s) inside glass: glass in glass bends only its parent's content, not the scene`)
      if (glassCount && facts.live === 0) add('FAIL', 'glass', `${theme}: no glass was drawn (is the library loaded?)`)
      await page.close()
    }

    // 눌러도 아무 일 없는 컨트롤
    if (stage === 'page') {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
      await page.goto(url, { waitUntil: 'load' })
      await page.waitForTimeout(500)
      const dead = await page.evaluate(deadControls)
      if (dead.length) add('FAIL', 'dead', `Controls that do nothing: ${dead.slice(0, 6).join(', ')}${dead.length > 6 ? '…' : ''}`)
      await page.close()
    }
  } finally {
    await browser.close()
  }
}

// e2e/lib/dead.mjs 와 같은 방법: 누르고 DOM·스크롤·포커스·토스트가 바뀌는지 본다 (혼자 바뀌는 곳은 먼저 배워 둔다)
async function deadControls() {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  const name = (e) => (e.getAttribute('aria-label') || e.textContent.trim().replace(/\s+/g, ' ') || e.tagName).slice(0, 40)
  let records = []
  const observer = new MutationObserver((list) => records.push(...list))
  const roots = () => [document.documentElement, ...[...document.querySelectorAll('*')].filter((n) => n.shadowRoot).map((n) => n.shadowRoot)]
  const seen = new WeakSet()
  const watch = () => roots().forEach((r) => !seen.has(r) && (seen.add(r), observer.observe(r, { subtree: true, childList: true, attributes: true, characterData: true })))
  const take = () => {
    records.push(...observer.takeRecords())
    const out = records
    records = []
    return out
  }
  const noisy = new Set()
  watch()
  await wait(1200)
  take().forEach((r) => noisy.add(r.target))
  const isNoise = (r) => [...noisy].some((n) => n === r.target || (r.type !== 'attributes' && n.contains(r.target)))
  const dead = []
  for (const e of document.querySelectorAll('button,a[href]')) {
    if (!e.isConnected || e.offsetWidth === 0 || e.disabled || e.closest('dialog:not([open]),tobi-dialog:not([open]),[inert]')) continue
    const href = e.getAttribute('href')
    if (href !== null && (!href.startsWith('#') || (href.length > 1 && document.getElementById(href.slice(1))))) continue
    watch()
    await wait(250)
    take()
    const before = [scrollX, scrollY, document.activeElement]
    e.click()
    let changed = false
    for (let i = 0; i < 8 && !changed; i++) {
      await wait(40)
      changed = take().some((r) => !isNoise(r))
    }
    if (!changed && scrollX === before[0] && scrollY === before[1] && document.activeElement === before[2]) dead.push(name(e))
    document.querySelectorAll('tobi-dialog[open]').forEach((d) => d.close())
    document.querySelectorAll('dialog[open]').forEach((d) => d.close())
  }
  observer.disconnect()
  return dead
}

if (has('render')) await render()

const live = results.filter((r) => !(r.level === 'REFLEX' && waived.has(r.id)))
if (has('json')) console.log(JSON.stringify({ file, stage, results: live, waived: [...waived] }, null, 2))
else {
  for (const r of live) console.log(`${r.level.padEnd(6)} ${r.id.padEnd(14)} ${r.message}`)
  const fails = live.filter((r) => r.level === 'FAIL').length
  const reflexes = live.filter((r) => r.level === 'REFLEX').length
  console.log(`\n${fails} FAIL, ${reflexes} REFLEX${waived.size ? `, ${waived.size} waived` : ''}${has('render') ? '' : ' (source only: add --render)'}`)
}
process.exit(live.some((r) => r.level === 'FAIL') ? 1 : 0)
