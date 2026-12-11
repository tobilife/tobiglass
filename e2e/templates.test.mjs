// 템플릿 품질: 320px 폰 폭, 그려진 화면에서 잰 글자 대비, 가장 작은 글자 크기, 누르는 크기(24px),
// 키보드 포커스가 보이는지. 두 테마 모두.
//
// 아직 못 고친 템플릿은 e2e/template-debt.json 에 검사 이름으로 적혀 있다 (빚 목록).
// - 빚에 없는 검사가 실패하면 실패다 (새로 망가뜨림).
// - 빚에 있는데 통과하면 그것도 실패다: 목록에서 지워야 한다 (목록은 줄기만 한다).
// 결과는 늘 template-quality.json 에 적는다. TEMPLATE_DEBT=record 로 돌리면 실패하지 않는다.
// TEMPLATES=03,105 로 몇 개만 돌릴 수 있다.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join, normalize } from 'node:path'
import { after, before, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

import { chromium } from 'playwright'

import { crop, decodePng, diffRatio } from './lib/png.mjs'
import { collectSmallTargets, collectText, focused, HIDE_TEXT, required, textContrast } from './lib/quality.mjs'

const ROOT = fileURLToPath(new URL('../', import.meta.url))
const DEBT_FILE = ROOT + 'e2e/template-debt.json'
const debt = JSON.parse(readFileSync(DEBT_FILE, 'utf8'))
const RECORD = process.env.TEMPLATE_DEBT === 'record'
const ONLY = process.env.TEMPLATES?.split(',').filter(Boolean)
const MIN_TEXT = 11
const FOCUS_STOPS = 20

const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp' }
let origin = ''
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[/\\]+/, '')
  const file = join(ROOT, path)
  if (!file.startsWith(ROOT) || !existsSync(file) || !statSync(file).isFile()) return res.writeHead(404).end()
  res.writeHead(200, { 'content-type': TYPES[file.split('.').pop()] ?? 'application/octet-stream' }).end(readFileSync(file))
})

const templates = readdirSync(ROOT + 'templates')
  .filter((f) => /^\d{2,4}-.*\.html$/.test(f))
  .filter((f) => !ONLY || ONLY.some((id) => f.startsWith(id + '-')))
  .sort((a, b) => parseInt(a) - parseInt(b))
const results = {}

let browser
before(async () => {
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  origin = 'http://127.0.0.1:' + server.address().port
  browser = await chromium.launch()
})
after(async () => {
  await browser?.close()
  server.close()
  // CI는 이 파일을 요약해 검사 결과에 주석으로 붙인다 (scripts/template-quality-report.mjs)
  writeFileSync(ROOT + 'template-quality.json', JSON.stringify(results, null, 1) + '\n')
})

async function open(file, options) {
  const context = await browser.newContext({ deviceScaleFactor: 1, reducedMotion: 'reduce', ...options })
  const page = await context.newPage()
  await page.goto(`${origin}/templates/${file}`)
  // 글꼴, 유리 부착, 끝이 있는 움직임이 끝날 때까지
  await page
    .waitForFunction(
      () =>
        document.fonts.status === 'loaded' &&
        document.getAnimations().every((a) => a.playState !== 'running' || !Number.isFinite(a.effect?.getComputedTiming().endTime)) &&
        [...document.querySelectorAll('[data-glass]')].every((e) => e.offsetWidth === 0 || e.hasAttribute('data-tobiglass')),
      null,
      { timeout: 5000 },
    )
    .catch(() => {})
  await page.waitForTimeout(300)
  return { page, close: () => context.close() }
}

async function phone(file, colorScheme, issues) {
  const at320 = await open(file, { colorScheme, viewport: { width: 320, height: 700 } })
  const over = await at320.page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  if (over > 0) issues.overflow320.push(`${colorScheme}: ${over}px wider than a 320px phone`)
  await at320.close()

  const { page, close } = await open(file, { colorScheme, viewport: { width: 375, height: 760 } })
  const texts = await collectText(page)
  for (const t of texts) if (t.size < MIN_TEXT) issues.tinyText.push(`${colorScheme}: ${t.size}px "${t.text}" (${t.where})`)
  for (const s of await collectSmallTargets(page)) issues.targets.push(`${colorScheme}: ${s}`)
  // 글자만 지운 화면을 통째로 찍는다 (잘라 찍으면 높은 배율에서 필터가 빠진다)
  await page.addStyleTag({ content: HIDE_TEXT })
  await page.waitForTimeout(150)
  const shot = decodePng(await page.screenshot({ fullPage: true, animations: 'disabled' }))
  for (const t of texts) {
    const c = textContrast(shot, t.box, t.color)
    const need = required(t.size, t.weight)
    if (c !== null && c < need) issues.contrast.push(`${colorScheme}: ${c.toFixed(2)}:1 < ${need} "${t.text}" (${t.where})`)
  }
  await close()
}

async function keyboard(file, colorScheme, issues) {
  const { page, close } = await open(file, { colorScheme, viewport: { width: 1280, height: 900 } })
  const stops = []
  for (let i = 0; i < FOCUS_STOPS; i++) {
    await page.keyboard.press('Tab')
    await page.waitForTimeout(120)
    const f = await focused(page)
    if (!f) break
    if (stops.length && stops[0].name === f.name && stops[0].x === f.x && stops[0].y === f.y) break
    if (!f.visible) {
      issues.focus.push(`${colorScheme}: focus goes to something not on screen ("${f.name}")`)
      continue
    }
    const clip = { x: Math.max(0, Math.floor(f.x - 6)), y: Math.max(0, Math.floor(f.y - 6)) }
    clip.width = Math.min(1280 - clip.x, Math.ceil(f.width + 12))
    clip.height = Math.min(900 - clip.y, Math.ceil(f.height + 12))
    if (clip.width < 4 || clip.height < 4) continue
    stops.push({ ...f, clip, on: decodePng(await page.screenshot({ clip, animations: 'disabled' })), index: i })
    await page.evaluate((i) => ((window.__stops ??= [])[i] = document.activeElement), i)
  }
  // 같은 자리를 포커스 없이 다시 찍어 비교한다
  await page.evaluate(() => document.activeElement?.blur())
  for (const s of stops) {
    await page.evaluate((i) => window.__stops[i]?.scrollIntoView({ block: 'center', inline: 'nearest' }), s.index)
    await page.waitForTimeout(120)
    const off = decodePng(await page.screenshot({ clip: s.clip, animations: 'disabled' }))
    if (off.width !== s.on.width || off.height !== s.on.height) continue
    if (diffRatio(s.on, off) < 0.01) issues.focus.push(`${colorScheme}: no visible focus on "${s.name}"`)
  }
  await close()
}

describe('template quality', { concurrency: 4 }, () => {
  for (const file of templates) {
    it(file, async () => {
      const issues = { overflow320: [], tinyText: [], targets: [], contrast: [], focus: [] }
      for (const colorScheme of ['light', 'dark']) {
        await phone(file, colorScheme, issues)
        await keyboard(file, colorScheme, issues)
      }
      const failing = Object.keys(issues).filter((k) => issues[k].length)
      results[file] = Object.fromEntries(failing.map((k) => [k, [...new Set(issues[k])]]))
      if (RECORD) return
      const owed = debt[file] ?? []
      const fresh = failing.filter((k) => !owed.includes(k))
      const paid = owed.filter((k) => !failing.includes(k))
      assert.deepEqual(fresh, [], `new failures:\n${fresh.map((k) => `${k}:\n  ${[...new Set(issues[k])].slice(0, 12).join('\n  ')}`).join('\n')}`)
      assert.deepEqual(paid, [], `fixed: remove ${paid.join(', ')} for ${file} from e2e/template-debt.json`)
    })
  }
})
