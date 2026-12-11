// 템플릿 품질: 320px 폰 폭, 그려진 화면에서 잰 글자 대비, 가장 작은 글자 크기, 누르는 크기(24px),
// 키보드 포커스가 보이는지. 두 테마 모두.
//
// 아직 못 고친 템플릿은 e2e/template-debt.json 에 검사 이름으로 적혀 있다 (빚 목록).
// - 빚에 없는 검사가 실패하면 실패다 (새로 망가뜨림).
// - 빚에 있는데 통과하면 그것도 실패다: 목록에서 지워야 한다 (목록은 줄기만 한다).
// 결과는 늘 template-quality.json 에 적는다. TEMPLATE_DEBT=record 로 돌리면 실패하지 않는다.
// TEMPLATES=03,105 로 몇 개만 돌릴 수 있다.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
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
// 휴대폰 화면 높이와, 대비를 재는 화면 수의 상한
const VIEW_H = 760
// 대비 실패 화면을 남길 폴더 (없으면 남기지 않는다)
const SHOTS = process.env.TEMPLATE_SHOTS
const SCREENS = 12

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

async function open(file, options, reducedTransparency = false) {
  const context = await browser.newContext({ deviceScaleFactor: 1, reducedMotion: 'reduce', ...options })
  const page = await context.newPage()
  if (reducedTransparency) {
    const cdp = await context.newCDPSession(page)
    // 이 호출은 Playwright 가 맞춘 미디어 특성을 모두 덮어쓰므로, 색 구성과 움직임 줄이기도 다시 적는다
    await cdp.send('Emulation.setEmulatedMedia', {
      features: [
        { name: 'prefers-reduced-transparency', value: 'reduce' },
        { name: 'prefers-color-scheme', value: options.colorScheme ?? 'light' },
        { name: 'prefers-reduced-motion', value: 'reduce' },
      ],
    })
  }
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

  const { page, close } = await open(file, { colorScheme, viewport: { width: 375, height: VIEW_H } })
  for (const s of await collectSmallTargets(page)) issues.targets.push(`${colorScheme}: ${s}`)
  await screens(page, file, colorScheme, issues, 'contrast', SCREENS)
  await close()

  // 투명도 줄이기: 유리가 단색으로 바뀌어도 글자가 읽혀야 한다 (첫 화면만)
  const solid = await open(file, { colorScheme, viewport: { width: 375, height: VIEW_H } }, true)
  await screens(solid.page, file, colorScheme, issues, 'solid', 1)
  await solid.close()
}

// 실패한 화면을 글자째 찍고, 잰 상자를 빨간 테두리로 그려 남긴다 (CI 산출물로 올라간다)
async function markShot(page, boxes, name) {
  mkdirSync(SHOTS, { recursive: true })
  const marks = await page.evaluate((boxes) => {
    const layer = document.createElement('div')
    layer.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;z-index:2147483647;pointer-events:none'
    for (const b of boxes) {
      const d = document.createElement('div')
      d.style.cssText = `position:absolute;left:${b.x - 2}px;top:${b.y - 2}px;width:${b.width + 4}px;height:${b.height + 4}px;outline:2px solid red`
      layer.append(d)
    }
    layer.id = 'quality-marks'
    document.documentElement.append(layer)
    return true
  }, boxes)
  if (marks) await page.screenshot({ path: join(SHOTS, name), animations: 'disabled' })
  await page.evaluate(() => document.getElementById('quality-marks')?.remove())
}

async function screens(page, file, colorScheme, issues, key, limit) {
  // 색 전환이 글자 지우기를 늦추지 않게
  await page.addStyleTag({ content: '*,*::before,*::after{transition:none!important}' })
  // 휴대폰 화면 높이만큼씩 내려가며 그 화면 그대로 찍는다.
  // 통째로 찍으면 창이 늘어나며 100vh 배치가 바뀌어 글자 자리가 어긋난다.
  const seen = new Set()
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0, n = 0; y < height && n < limit; y += VIEW_H - 60, n++) {
    const top = await page.evaluate((y) => (scrollTo({ top: y, behavior: 'instant' }), scrollY), y)
    await page.waitForTimeout(n ? 250 : 0)
    const texts = (await collectText(page)).filter((t) => {
      const key = `${t.text}|${Math.round(t.box.x)}|${Math.round(t.box.y)}`
      const inside = t.box.y >= top && t.box.y + t.box.height <= top + VIEW_H
      if (!inside || seen.has(key)) return false
      seen.add(key)
      return true
    })
    for (const t of texts) {
      const line = `${colorScheme}: ${t.size}px "${t.text}" (${t.where})`
      if (t.size < MIN_TEXT && !issues.tinyText.includes(line)) issues.tinyText.push(line)
    }
    const hide = await page.addStyleTag({ content: HIDE_TEXT })
    await page.waitForTimeout(100)
    const shot = decodePng(await page.screenshot({ animations: 'disabled' }))
    await hide.evaluate((e) => e.remove())
    const failed = []
    for (const t of texts) {
      const c = textContrast(shot, { ...t.box, y: t.box.y - top }, t.color)
      const need = required(t.size, t.weight)
      if (c !== null && c < need) {
        // 무엇 위에서 쟀는지 남긴다: 상자 가운데 픽셀 색과 화면 안 자리
        const b = { ...t.box, y: t.box.y - top }
        const px = (Math.min(shot.height - 1, Math.max(0, Math.round(b.y + b.height / 2))) * shot.width + Math.min(shot.width - 1, Math.max(0, Math.round(b.x + b.width / 2)))) * 4
        const hex = '#' + [0, 1, 2].map((k) => shot.data[px + k].toString(16).padStart(2, '0')).join('')
        const line = `${colorScheme}: ${c.toFixed(2)}:1 < ${need} "${t.text}" (${t.where}) on ${hex} at ${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`
        failed.push(t.box)
        if (!issues[key].includes(line)) issues[key].push(line)
      }
    }
    if (failed.length && SHOTS) await markShot(page, failed, `${file.replace(/\.html$/, '')}-${key}-${colorScheme}-${n}.png`)
    if (top + VIEW_H >= height) break
  }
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
      const issues = { overflow320: [], tinyText: [], targets: [], contrast: [], solid: [], focus: [] }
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
