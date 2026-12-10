// 갤러리 썸네일을 만든다: site/thumbs/<id>-light.webp, <id>-dark.webp 와 manifest.json.
// 갤러리가 템플릿마다 iframe을 띄우면 화면 하나에 유리 수백 개가 동시에 GPU 렌더 패스를 쓴다.
// 그래서 목록은 그림으로 보여 주고, 살아 있는 미리보기는 한 번에 하나만 연다.
// 사용: node scripts/thumbs.mjs            (내용이 바뀐 것만)
//       node scripts/thumbs.mjs --all      (전부)
//       node scripts/thumbs.mjs 03 105     (고른 것만)
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

import { chromium } from 'playwright'

import { loadTemplates, ROOT } from './templates.mjs'

export const THUMBS = ROOT + 'site/thumbs/'
export const THUMB_WIDTH = 480
export const THUMB_HEIGHT = 360
const VIEW = { width: 1000, height: 750 }
const THEMES = ['light', 'dark']

export const hashOf = (html) => createHash('sha256').update(html).digest('hex').slice(0, 16)

export function readManifest() {
  return existsSync(THUMBS + 'manifest.json') ? JSON.parse(readFileSync(THUMBS + 'manifest.json', 'utf8')) : {}
}

/** 썸네일이 없거나 템플릿이 바뀐 것. */
export function staleThumbs(templates, manifest = readManifest()) {
  return templates.filter((t) => manifest[t.id] !== hashOf(t.html) || THEMES.some((th) => !existsSync(`${THUMBS}${t.id}-${th}.webp`)))
}

async function main() {
  const args = process.argv.slice(2)
  const templates = loadTemplates()
  const manifest = readManifest()
  const todo = args.includes('--all') ? templates : args.length ? templates.filter((t) => args.includes(t.id)) : staleThumbs(templates, manifest)
  mkdirSync(THUMBS, { recursive: true })
  if (todo.length === 0) return console.log('thumbs: up to date')

  const browser = await chromium.launch()
  // 줄이기는 브라우저 캔버스로 한다 (의존성 없이 WebP)
  const shrinker = await (await browser.newContext()).newPage()
  const shrink = (png) =>
    shrinker.evaluate(
      async ({ b64, w, h }) => {
        const img = new Image()
        img.src = 'data:image/png;base64,' + b64
        await img.decode()
        const c = document.createElement('canvas')
        c.width = w
        c.height = h
        const ctx = c.getContext('2d')
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(img, 0, 0, w, h)
        return c.toDataURL('image/webp', 0.78).split(',')[1]
      },
      { b64: png.toString('base64'), w: THUMB_WIDTH, h: THUMB_HEIGHT },
    )

  const queue = [...todo]
  const worker = async () => {
    for (let t = queue.shift(); t; t = queue.shift()) {
      for (const colorScheme of THEMES) {
        const context = await browser.newContext({ viewport: VIEW, colorScheme, reducedMotion: 'reduce' })
        const page = await context.newPage()
        await page.goto(pathToFileURL(ROOT + 'templates/' + t.file).href)
        // 굴절 맵이 다 오고 글꼴이 그려질 때까지
        await page.evaluate(async () => {
          await document.fonts?.ready
          const handles = [...document.querySelectorAll('[data-glass]')].map((e) => window.TobiGlass?.glassOf?.(e)?.ready)
          await Promise.all(handles)
        })
        await page.waitForTimeout(400)
        const webp = await shrink(await page.screenshot({ type: 'png' }))
        writeFileSync(`${THUMBS}${t.id}-${colorScheme}.webp`, Buffer.from(webp, 'base64'))
        await context.close()
      }
      manifest[t.id] = hashOf(t.html)
      process.stdout.write('.')
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()])
  await browser.close()
  // 없어진 템플릿의 항목은 지운다
  const ids = new Set(templates.map((t) => t.id))
  const sorted = Object.fromEntries(Object.entries(manifest).filter(([id]) => ids.has(id)).sort((a, b) => parseInt(a[0]) - parseInt(b[0])))
  writeFileSync(THUMBS + 'manifest.json', JSON.stringify(sorted, null, 1) + '\n')
  console.log(`\nthumbs: ${todo.length} template(s) → site/thumbs/`)
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main()
