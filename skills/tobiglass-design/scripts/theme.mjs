#!/usr/bin/env node
// tobiglass-design 테마 도구: 테마 목록·검증·색인, 세 개 나눠 주기(deal), 페이지 골격 뽑기(draw),
// 토큰 파일 만들기(scaffold), 미리보기 그림(preview). Node 18+, 의존성 없음 (preview 만 playwright 가 있으면 쓴다).
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const SKILL = join(HERE, '..')
const THEMES = join(SKILL, 'references', 'themes')
const INDEX = join(THEMES, 'index.json')
const CDN = 'https://tobilife.github.io/tobiglass'
const GENRES = ['atmospheric', 'modern-minimal', 'editorial', 'playful']
const SCHEMES = ['dark', 'light']
/** 테마가 반드시 정하는 토큰. 색은 모두 light-dark() 로 두 테마를 함께 준다. */
export const REQUIRED_TOKENS = ['--bg', '--surface', '--ink', '--soft', '--line', '--accent', '--accent-ink', '--font-display', '--font-body', '--radius', '--radius-small', '--glass-tint', '--glass-bevel', '--glass-depth']
const COLOR_TOKENS = ['--bg', '--surface', '--ink', '--soft', '--line', '--accent', '--accent-ink', '--glass-tint']
const MAX_THEME_BYTES = 8 * 1024
const SECTIONS = ['Tokens', 'Scene', 'Glass', 'Type', 'Controls', 'Motion', 'Voice', 'Do-nots']

const args = process.argv.slice(2)
const flag = (name, fallback = null) => {
  const at = args.indexOf(`--${name}`)
  return at >= 0 && args[at + 1] !== undefined && !args[at + 1].startsWith('--') ? args[at + 1] : fallback
}
const has = (name) => args.includes(`--${name}`)
const isSlug = (s) => /^[a-z0-9][a-z0-9-]*$/.test(s)

// ── 읽기 ────────────────────────────────────────────────────────────────────────

/** 테마 파일 하나를 읽어 머리말, 절, 토큰, 배경 SVG 로 나눈다. 틀리면 이유를 담아 던진다. */
export function parseTheme(source, file = 'theme') {
  const head = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(source)
  if (!head) throw new Error(`${file}: no front matter`)
  const meta = {}
  for (const line of head[1].split('\n')) {
    const m = /^([a-z]+):\s*(.*)$/.exec(line.trim())
    if (m) meta[m[1]] = m[2].trim()
  }
  for (const key of ['name', 'slug', 'genre', 'scheme', 'keywords', 'material', 'headline', 'line', 'examples'])
    if (!meta[key]) throw new Error(`${file}: front matter is missing "${key}"`)
  if (!isSlug(meta.slug)) throw new Error(`${file}: bad slug`)
  if (!GENRES.includes(meta.genre)) throw new Error(`${file}: genre must be one of ${GENRES.join(', ')}`)
  if (!SCHEMES.includes(meta.scheme)) throw new Error(`${file}: scheme must be dark or light`)
  const body = source.slice(head[0].length)
  const sections = {}
  const parts = body.split(/^## /m)
  for (const part of parts.slice(1)) {
    const title = part.slice(0, part.indexOf('\n')).trim()
    sections[title] = part.slice(part.indexOf('\n') + 1).trim()
  }
  for (const s of SECTIONS) if (!sections[s]) throw new Error(`${file}: section "## ${s}" is missing`)
  const css = /```css\n([\s\S]*?)```/.exec(sections.Tokens)?.[1]
  if (!css) throw new Error(`${file}: ## Tokens needs a css block`)
  const tokens = {}
  for (const m of css.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) tokens[m[1]] = m[2].trim()
  const scene = /```html\n([\s\S]*?)```/.exec(sections.Scene)?.[1]?.trim()
  if (!scene) throw new Error(`${file}: ## Scene needs an html block`)
  return {
    name: meta.name,
    slug: meta.slug,
    genre: meta.genre,
    scheme: meta.scheme,
    keywords: meta.keywords.split(',').map((k) => k.trim().toLowerCase()).filter(Boolean),
    material: meta.material,
    headline: meta.headline,
    line: meta.line,
    examples: meta.examples.split(',').map((e) => e.trim()).filter(Boolean),
    intro: parts[0].replace(/^# .*\n/, '').trim(),
    sections,
    css: css.trim(),
    tokens,
    scene,
  }
}

/** 규칙 검사: 비어 있으면 통과. */
export function validateTheme(theme, bytes) {
  const problems = []
  if (bytes > MAX_THEME_BYTES) problems.push(`file is ${bytes} bytes, the limit is ${MAX_THEME_BYTES}`)
  for (const token of REQUIRED_TOKENS) if (!theme.tokens[token]) problems.push(`token ${token} is missing`)
  for (const token of COLOR_TOKENS) {
    const value = theme.tokens[token] ?? ''
    if (value && !value.startsWith('light-dark(')) problems.push(`${token} must be light-dark(<light>, <dark>)`)
  }
  for (const [token, value] of Object.entries(theme.tokens)) {
    if (/linear-gradient\([^)]*(purple|violet|#8b5cf6|#7c3aed)[^)]*(blue|#3b82f6|#2563eb)/i.test(value)) problems.push(`${token}: purple-to-blue gradient`)
  }
  if (!/^<svg[\s>]/.test(theme.scene)) problems.push('scene must be one <svg>')
  if (!/viewBox="0 0 \d+ \d+"/.test(theme.scene)) problems.push('scene svg needs a viewBox')
  if (/<(script|foreignObject|image)\b/i.test(theme.scene)) problems.push('scene may not contain script, foreignObject or image')
  if (/\son[a-z]+\s*=/i.test(theme.scene)) problems.push('scene may not carry event handlers (on…=)')
  if (/(https?:)?\/\//.test(theme.scene.replace(/xmlns="[^"]*"/g, ''))) problems.push('scene may not load anything')
  if (theme.scene.length > 4000) problems.push(`scene is ${theme.scene.length} characters, the limit is 4000`)
  if (/(?:[:=]\s*"?|\s)#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|oklch\(|oklab\(/i.test(theme.scene)) problems.push('scene colours are style="fill:var(--scene-…)", never literals')
  if (/\b(fill|stroke|stop-color)="(?!none)/.test(theme.scene)) problems.push('scene colour attributes cannot take var(): use style="fill:var(--scene-…)"')
  for (const id of theme.examples) if (!/^\d{2,4}$/.test(id)) problems.push(`example "${id}" is not a template id`)
  if (theme.headline.split(/\s+/).length > 7) problems.push('headline is longer than seven words')
  if (theme.line.split(/\s+/).length > 14) problems.push('line is longer than fourteen words')
  return problems
}

export function loadThemes() {
  if (!existsSync(THEMES)) return []
  return readdirSync(THEMES)
    .filter((f) => f.endsWith('.md') && f !== 'README.md')
    .sort()
    .map((f) => {
      const source = readFileSync(join(THEMES, f), 'utf8')
      const theme = parseTheme(source, f)
      if (`${theme.slug}.md` !== f) throw new Error(`${f}: slug "${theme.slug}" does not match the file name`)
      return { ...theme, file: f, bytes: Buffer.byteLength(source) }
    })
}

// ── 나눠 주기 ───────────────────────────────────────────────────────────────────

function readLog(path) {
  if (!path || !existsSync(path)) return []
  try {
    const data = JSON.parse(readFileSync(path, 'utf8'))
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

/** 씨앗으로 섞는다 (같은 씨앗 = 같은 결과: 재현할 수 있게) */
function shuffle(list, seed) {
  const out = [...list]
  let h = createHash('sha256').update(seed).digest()
  let at = 0
  const next = () => {
    if (at + 4 > h.length) {
      h = createHash('sha256').update(h).digest()
      at = 0
    }
    const n = h.readUInt32BE(at)
    at += 4
    return n / 2 ** 32
  }
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** 프롬프트에 맞고, 최근에 쓴 것과 겹치지 않는 세 개 */
export function deal(themes, { prompt = '', genre = null, recent = [], n = 3, seed = randomBytes(4).toString('hex') } = {}) {
  const words = prompt.toLowerCase()
  const used = new Set(recent.slice(0, 6))
  const scored = themes.map((t) => {
    let score = 0
    for (const k of t.keywords) if (k && words.includes(k)) score += k.includes(' ') ? 3 : 2
    if (genre && t.genre === genre) score += 4
    if (used.has(t.slug)) score -= 100
    return { t, score }
  })
  const mixed = shuffle(scored, seed).sort((a, b) => b.score - a.score)
  // 셋이 서로 다르게: 같은 장르와 같은 바탕(어둠/밝음)이 셋을 다 차지하지 않게
  const picked = []
  for (const { t } of mixed) {
    if (picked.length >= n) break
    const sameGenre = picked.filter((p) => p.genre === t.genre).length
    const sameScheme = picked.filter((p) => p.scheme === t.scheme).length
    if (picked.length >= 1 && sameGenre >= 2) continue
    if (picked.length === 2 && sameScheme === 2) continue
    picked.push(t)
  }
  for (const { t } of mixed) if (picked.length < n && !picked.includes(t)) picked.push(t)
  return { seed, themes: picked }
}

// ── 페이지 골격 ─────────────────────────────────────────────────────────────────

const SHAPES = {
  'stage': 'The product itself, live and large, fills the first screen; words sit in a narrow column beside it.',
  'object-led': 'One thing (a device, a card, a ticket) is the hero, set on the scene at real scale; everything after is about it.',
  'workbench': 'A working tool on the first screen: the visitor uses it before reading anything.',
  'long-document': 'A readable column of prose with glass margin notes; the scene shows only at the edges.',
  'index': 'A dense, filterable list is the page: the first screen is the list itself.',
  'letter': 'One person writes to the reader: a single column, a signature, one action at the end.',
  'comparison': 'Two or three options side by side, the difference drawn, one recommended.',
  'timeline': 'A sequence across time or steps is the spine; sections hang off it.',
}
const HEROES = ['split: words left, the object right', 'stacked: words over a wide object', 'object first: the thing, then one line under it', 'full-bleed scene with a glass panel holding the words', 'tool: the control is the headline']
const NAVS = ['a glass pill floating at the top, wordmark and one action', 'a plain top row, links left, action right, glass only on the action', 'a side rail on desktop that becomes a bottom bar on phones', 'no nav: the wordmark sits in the hero and the footer carries the links']
const FOOTERS = ['one line: wordmark, three links, the year', 'a glass shelf with the action repeated', 'a sitemap in four short columns on solid ground']
const GLASS = ['the nav and the primary card only', 'controls only (buttons, switches, segmented): panels are solid', 'one large glass panel per screen, everything else solid', 'glass chips and tiles over a busy scene, text on solid cards']
const LEAVE_OUT = ['three identical feature cards with icons', 'a logo wall', 'a stats band', 'a testimonial carousel', 'an FAQ accordion', 'a newsletter band', 'a pricing table', 'a step-by-step "how it works" row']

export function draw({ material = 'product', job = 'sign up', theme = null, seed = randomBytes(4).toString('hex'), recent = [] } = {}) {
  const pick = (list, salt) => shuffle(list, `${seed}:${salt}`)[0]
  let shapes = Object.keys(SHAPES)
  if (material === 'words') shapes = ['long-document', 'letter', 'index', 'timeline']
  if (material === 'photo') shapes = ['object-led', 'stage', 'timeline', 'comparison']
  const lastShape = recent.find((r) => r.shape)?.shape
  shapes = shapes.filter((s) => s !== lastShape)
  const shape = pick(shapes, 'shape')
  return {
    seed,
    theme,
    job,
    shape,
    shapeNote: SHAPES[shape],
    hero: pick(HEROES, 'hero'),
    nav: pick(NAVS, 'nav'),
    footer: pick(FOOTERS, 'footer'),
    glass: pick(GLASS, 'glass'),
    leaveOut: shuffle(LEAVE_OUT, `${seed}:out`).slice(0, 2),
  }
}

// ── 스캐폴드 ───────────────────────────────────────────────────────────────────

export function scaffold(theme) {
  const base = `/* tobiglass-design base: decided once, not per page */
*{box-sizing:border-box}
:root{color-scheme:light dark}
:root[data-theme=light]{color-scheme:light}
:root[data-theme=dark]{color-scheme:dark}
html,body{overflow-x:clip}
body{margin:0;min-height:100dvh;background:var(--bg);color:var(--ink);font:16px/1.55 var(--font-body);-webkit-font-smoothing:antialiased}
h1,h2,h3{font-family:var(--font-display);line-height:1.05;margin:0;overflow-wrap:break-word;min-width:0;text-wrap:balance}
p{margin:0;text-wrap:pretty}
a{color:inherit}
:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
.scene{position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none}
.scene svg{width:100%;height:100%;display:block}
.vh{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
tobi-switch{--switch-on:var(--accent);--switch-off:var(--line)}
tobi-slider{--slider-fill:var(--accent);--slider-rail:var(--line)}
tobi-checkbox{--checkbox-on:var(--accent);--checkbox-mark:var(--accent-ink)}
tobi-segmented{--segmented-bg:var(--surface)}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:1ms!important;animation-iteration-count:1!important;transition-duration:1ms!important;scroll-behavior:auto!important}}
`
  const tokens = `/* tobiglass-design theme: ${theme.name} (${theme.slug}) */\n${theme.css}\n`
  return { 'tokens.css': tokens, 'base.css': base }
}

// ── 미리보기 ───────────────────────────────────────────────────────────────────

export function previewHtml(theme, { bundle = `${CDN}/tobiglass.global.js`, icons = `${CDN}/tobiglass-icons.global.js`, scheme = theme.scheme } = {}) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  return `<!doctype html><html lang="en" data-theme="${scheme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(theme.name)} preview</title>
<style>
${scaffold(theme)['base.css']}
${theme.css}
.wrap{width:min(1080px,calc(100% - 48px));margin:0 auto;padding:28px 0 40px;display:grid;gap:56px}
nav{display:flex;align-items:center;gap:20px;padding:10px 10px 10px 22px;border-radius:999px}
nav b{font-family:var(--font-display);font-size:18px;margin-right:auto}
nav a{font-size:15px;color:var(--soft);text-decoration:none}
.hero{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:40px;align-items:center}
h1{font-size:clamp(40px,6vw,72px);letter-spacing:-.03em}
.hero p{font-size:19px;color:var(--soft);margin-top:18px;max-width:34ch}
.acts{display:flex;gap:12px;margin-top:28px;flex-wrap:wrap}
.btn{font:600 15px/1 var(--font-body);height:46px;padding:0 22px;border-radius:var(--radius-small);border:0;color:var(--ink);cursor:pointer}
.btn.primary{background:var(--accent);color:var(--accent-ink)}
.card{border-radius:var(--radius);padding:22px;display:grid;gap:18px}
.row{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:15px}
.chips{display:flex;gap:8px;flex-wrap:wrap}
.chip{font-size:13px;padding:7px 12px;border-radius:999px;border:1px solid var(--line);background:var(--surface)}
.tiles{display:flex;gap:14px;font-size:22px;color:var(--ink)}
@media (max-width:760px){.hero{grid-template-columns:minmax(0,1fr)}}
</style></head><body>
<div class="scene" aria-hidden="true">${theme.scene}</div>
<div class="wrap">
<nav data-glass><b>${esc(theme.name)}</b><a href="#">Work</a><a href="#">Notes</a><button class="btn primary" type="button">Start</button></nav>
<section class="hero"><div><h1>${esc(theme.headline)}</h1><p>${esc(theme.line)}</p>
<div class="acts"><button class="btn primary" type="button" data-glass-press>Get started</button><button class="btn" type="button" data-glass data-glass-press>See how</button></div></div>
<div class="card" data-glass><div class="row"><span>Notifications</span><tobi-switch checked aria-label="Notifications"></tobi-switch></div>
<tobi-slider value="60" aria-label="Level"></tobi-slider>
<div class="chips"><span class="chip">${esc(theme.genre)}</span><span class="chip">${esc(theme.scheme)}</span><span class="chip">${esc(theme.slug)}</span></div>
<div class="tiles"><tobi-icon name="sparkles" tile></tobi-icon><tobi-icon name="sun" tile></tobi-icon><tobi-icon name="bell" tile></tobi-icon><tobi-icon name="heart" tile></tobi-icon></div></div></section>
</div>
<script src="${bundle}"></script><script src="${icons}"></script>
</body></html>`
}

const asUrl = (value) => (value && !/^[a-z]+:/.test(value) ? pathToFileURL(resolve(value)).href : value)

async function renderPreviews(themes, { out = THEMES, bundle, icons } = {}) {
  bundle = asUrl(bundle)
  icons = asUrl(icons)
  let chromium
  try {
    ;({ chromium } = await import('playwright'))
  } catch {
    throw new Error('preview needs playwright: npm i -D playwright')
  }
  const browser = await chromium.launch()
  const temp = mkdtempSync(join(tmpdir(), 'tobiglass-preview-'))
  try {
    for (const theme of themes) {
      const shots = []
      for (const scheme of ['light', 'dark']) {
        const page = await browser.newPage({ viewport: { width: 1200, height: 640 }, reducedMotion: 'reduce' })
        // 파일로 열어야 file:// 번들도 불러온다 (setContent 의 about:blank 는 막는다)
        const file = join(temp, `${theme.slug}-${scheme}.html`)
        writeFileSync(file, previewHtml(theme, { bundle, icons, scheme }))
        await page.goto(pathToFileURL(file).href, { waitUntil: 'load' })
        await page.waitForFunction(() => document.querySelectorAll('[data-tobiglass]').length >= 2, null, { timeout: 10000 }).catch(() => {})
        await page.evaluate(() => Promise.all([...document.querySelectorAll('[data-tobiglass]')].map((e) => window.TobiGlass?.glassOf(e)?.ready)))
        await page.waitForTimeout(300)
        shots.push((await page.screenshot({ type: 'png' })).toString('base64'))
        await page.close()
      }
      // 밝음과 어둠을 나란히 한 장으로 (webp)
      const page = await browser.newPage({ viewport: { width: 1200, height: 320 } })
      const data = await page.evaluate(async (images) => {
        const canvas = new OffscreenCanvas(1200, 320)
        const ctx = canvas.getContext('2d')
        for (const [i, b64] of images.entries()) {
          const blob = await (await fetch(`data:image/png;base64,${b64}`)).blob()
          ctx.drawImage(await createImageBitmap(blob), i * 600, 0, 600, 320)
        }
        const out = await canvas.convertToBlob({ type: 'image/webp', quality: 0.8 })
        return [...new Uint8Array(await out.arrayBuffer())]
      }, shots)
      await page.close()
      writeFileSync(join(out, `${theme.slug}.webp`), Buffer.from(data))
      console.log(`preview: ${theme.slug}.webp`)
    }
  } finally {
    await browser.close()
    rmSync(temp, { recursive: true, force: true })
  }
}

// ── 명령 ────────────────────────────────────────────────────────────────────────

function writeIndex(themes) {
  const index = themes.map((t) => ({
    name: t.name,
    slug: t.slug,
    genre: t.genre,
    scheme: t.scheme,
    keywords: t.keywords,
    material: t.material,
    examples: t.examples,
    file: `references/themes/${t.file}`,
    picture: existsSync(join(THEMES, `${t.slug}.webp`)) ? `references/themes/${t.slug}.webp` : null,
  }))
  writeFileSync(INDEX, JSON.stringify({ themes: index }, null, 1) + '\n')
  return index
}

function usage() {
  console.error(`usage:
  node theme.mjs list
  node theme.mjs validate [files…]
  node theme.mjs index
  node theme.mjs deal --prompt "<prompt>" [--genre <${GENRES.join('|')}>] [--log .tobiglass/log.json] [--seed <hex>] [--json]
  node theme.mjs draw --material photo|product|words --job "<job>" [--theme <slug>] [--log .tobiglass/log.json] [--seed <hex>]
  node theme.mjs scaffold <slug> [--dir <folder>] [--force]
  node theme.mjs log --entry '<json>' [--log .tobiglass/log.json]
  node theme.mjs preview [slugs…] [--bundle <path|url>] [--icons <path|url>]
  node theme.mjs html <slug> [--scheme light|dark]`)
  process.exit(2)
}

async function main() {
  const cmd = args[0]
  const rest = args.slice(1).filter((a, i, all) => !a.startsWith('--') && !(i > 0 && all[i - 1].startsWith('--')))
  const logPath = flag('log')
  if (cmd === 'list') {
    for (const t of loadThemes()) console.log(`${t.slug.padEnd(14)} ${t.genre.padEnd(15)} ${t.scheme.padEnd(6)} ${t.material}`)
  } else if (cmd === 'validate') {
    const files = rest.length ? rest.map((f) => resolve(f)) : readdirSync(THEMES).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => join(THEMES, f))
    let bad = 0
    const seen = new Map()
    for (const file of files) {
      const source = readFileSync(file, 'utf8')
      try {
        const theme = parseTheme(source, basename(file))
        const problems = validateTheme(theme, Buffer.byteLength(source))
        if (`${theme.slug}.md` !== basename(file)) problems.push('slug does not match the file name')
        const fingerprint = `${theme.tokens['--accent']}|${theme.tokens['--bg']}`
        if (seen.has(fingerprint)) problems.push(`same accent and ground as ${seen.get(fingerprint)}`)
        seen.set(fingerprint, theme.slug)
        if (problems.length) {
          bad++
          console.log(`FAIL ${basename(file)}\n  - ${problems.join('\n  - ')}`)
        } else console.log(`ok   ${basename(file)}`)
      } catch (e) {
        bad++
        console.log(`FAIL ${basename(file)}\n  - ${e.message}`)
      }
    }
    process.exit(bad ? 1 : 0)
  } else if (cmd === 'index') {
    console.log(`index: ${writeIndex(loadThemes()).length} themes`)
  } else if (cmd === 'deal') {
    const recent = readLog(logPath).map((e) => e.theme).filter(Boolean)
    const result = deal(loadThemes(), { prompt: flag('prompt', ''), genre: flag('genre'), recent, seed: flag('seed') ?? undefined })
    if (has('json')) console.log(JSON.stringify({ seed: result.seed, themes: result.themes.map((t) => t.slug) }))
    else {
      console.log(`dealt (seed ${result.seed}):`)
      result.themes.forEach((t, i) => console.log(`${i + 1}. ${t.name} (${t.slug}, ${t.genre}, ${t.scheme}): ${t.material}\n   picture: ${join(THEMES, `${t.slug}.webp`)}\n   file: ${join(THEMES, t.file)}`))
    }
  } else if (cmd === 'draw') {
    const recent = readLog(logPath)
    console.log(JSON.stringify(draw({ material: flag('material', 'product'), job: flag('job', 'sign up'), theme: flag('theme'), seed: flag('seed') ?? undefined, recent }), null, 2))
  } else if (cmd === 'scaffold') {
    const slug = rest[0]
    if (!slug || !isSlug(slug)) usage()
    const theme = loadThemes().find((t) => t.slug === slug)
    if (!theme) throw new Error(`no theme "${slug}"`)
    const dir = resolve(flag('dir', '.'))
    mkdirSync(dir, { recursive: true })
    for (const [name, text] of Object.entries(scaffold(theme))) {
      const file = join(dir, name)
      if (existsSync(file) && !has('force')) throw new Error(`${file} exists (use --force)`)
      writeFileSync(file, text)
      console.log(`wrote ${file}`)
    }
    console.log(`stamp: /* tobiglass-design · theme ${slug} · shape <shape> · signature <one line> */`)
  } else if (cmd === 'log') {
    if (!logPath) throw new Error('--log is required')
    const entry = JSON.parse(flag('entry', '{}'))
    const log = [{ ...entry, at: new Date().toISOString() }, ...readLog(logPath)].slice(0, 50)
    mkdirSync(dirname(resolve(logPath)), { recursive: true })
    writeFileSync(logPath, JSON.stringify(log, null, 1) + '\n')
    const missing = ['theme', 'shape', 'hero', 'nav', 'footer', 'signature'].filter((k) => !entry[k])
    console.log(missing.length ? `logged; missing: ${missing.join(', ')}` : 'logged')
  } else if (cmd === 'preview') {
    const all = loadThemes()
    const list = rest.length ? all.filter((t) => rest.includes(t.slug)) : all
    await renderPreviews(list, { bundle: flag('bundle') ?? undefined, icons: flag('icons') ?? undefined })
    writeIndex(all)
  } else if (cmd === 'html') {
    const theme = loadThemes().find((t) => t.slug === rest[0])
    if (!theme) usage()
    process.stdout.write(previewHtml(theme, { scheme: flag('scheme', theme.scheme), bundle: flag('bundle') ?? undefined, icons: flag('icons') ?? undefined }))
  } else usage()
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e.message)
    process.exit(1)
  })
}

export { pathToFileURL }
