// 성능 측정: 유리를 붙이고, 크기를 바꾸고, 많이 만드는 데 드는 메인 스레드 시간과 맵 인코딩 양을 잰다.
// 쓰임: node scripts/bench.mjs [이름=번들 경로 ...]   (기본: head=dist/tobiglass.global.js)
// 같은 기계에서 두 번들을 번갈아 재야 비교가 정직하다: CI의 bench 작업이 main과 PR을 함께 잰다.
// 헤드리스 Chromium은 소프트웨어 GPU라 합성(그리기) 시간은 실제 기기와 다르다. 그래서 스크립트·작업 시간과
// 인코딩 횟수·바이트만 잰다. 이것이 라이브러리가 직접 쓰는 비용이다.
import { appendFileSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { chromium } from 'playwright'

const RUNS = Number(process.env.BENCH_RUNS ?? 7)
const targets = (process.argv.slice(2).length ? process.argv.slice(2) : ['head=dist/tobiglass.global.js']).map((arg) => {
  const [name, path] = arg.includes('=') ? arg.split('=') : ['head', arg]
  return { name, path: resolve(path) }
})

// 인코딩을 센다: 동기(toDataURL)와 비동기(convertToBlob) 모두
const COUNTERS = `
window.__bench = { encodes: 0, bytes: 0 }
const toDataURL = HTMLCanvasElement.prototype.toDataURL
HTMLCanvasElement.prototype.toDataURL = function (...a) { const u = toDataURL.apply(this, a); __bench.encodes++; __bench.bytes += u.length; return u }
if (typeof OffscreenCanvas === 'function') {
  const toBlob = OffscreenCanvas.prototype.convertToBlob
  OffscreenCanvas.prototype.convertToBlob = async function (...a) { const b = await toBlob.apply(this, a); __bench.encodes++; __bench.bytes += Math.ceil(b.size * 4 / 3); return b }
}
`

const page = (bundle) => `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0}body{background:repeating-linear-gradient(45deg,#e11d48 0 10px,#fff 10px 20px,#2563eb 20px 30px);min-height:2000px}
.g{position:absolute;left:20px;top:20px;border-radius:24px}
</style></head><body><script src="${pathToFileURL(bundle).href}"></script></body></html>`

// 페이지 안에서 도는 시나리오들. 각각 { ms, ... }를 돌려준다
const SCENARIOS = {
  // 큰 면 하나: 붙이고 굴절이 걸릴 때까지
  'attach 900x500': async () => {
    const el = document.createElement('div')
    el.className = 'g'
    el.style.cssText += 'width:900px;height:500px;border-radius:40px'
    document.body.appendChild(el)
    const t = performance.now()
    const handle = TobiGlass.attachGlass(el)
    const sync = performance.now() - t
    await handle.ready
    while (!/url\(/.test(el.style.backdropFilter)) await new Promise((r) => setTimeout(r, 1))
    return { ms: performance.now() - t, sync }
  },
  // 크기가 모두 다른 버튼·카드 60개
  'attach 60 sizes': async () => {
    const els = []
    for (let i = 0; i < 60; i++) {
      const el = document.createElement('div')
      el.className = 'g'
      el.style.cssText += `left:${20 + (i % 6) * 10}px;top:${20 + i * 4}px;width:${80 + i * 7}px;height:${40 + (i % 10) * 16}px;border-radius:${12 + (i % 4) * 6}px`
      document.body.appendChild(el)
      els.push(el)
    }
    const t = performance.now()
    const handles = els.map((el) => TobiGlass.attachGlass(el))
    const sync = performance.now() - t
    await Promise.all(handles.map((h) => h.ready))
    return { ms: performance.now() - t, sync }
  },
  // 펼쳐지는 패널처럼 한 프레임마다 크기가 바뀐다 (60프레임)
  'resize 60 frames': async () => {
    const el = document.createElement('div')
    el.className = 'g'
    el.style.cssText += 'width:400px;height:240px'
    document.body.appendChild(el)
    const handle = TobiGlass.attachGlass(el)
    await handle.ready
    await new Promise((r) => requestAnimationFrame(r))
    let work = 0
    for (let i = 1; i <= 60; i++) {
      el.style.width = `${400 + i * 5}px`
      el.style.height = `${240 + i * 3}px`
      // 크기 바꾸기에서 다음 그리기 전까지(ResizeObserver 콜백 포함) 걸린 시간을 모은다
      const t = performance.now()
      await new Promise((r) => requestAnimationFrame(() => r()))
      work += performance.now() - t
    }
    await handle.ready
    return { ms: work }
  },
}

async function measure(browser, bundle, name) {
  const dir = mkdtempSync(join(tmpdir(), 'tobiglass-bench-'))
  writeFileSync(join(dir, 'index.html'), page(bundle))
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  await context.addInitScript(COUNTERS)
  const tab = await context.newPage()
  const errors = []
  tab.on('pageerror', (e) => errors.push(e.message))
  await tab.goto(pathToFileURL(join(dir, 'index.html')).href)
  const cdp = await context.newCDPSession(tab)
  await cdp.send('Performance.enable')
  const metric = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]))
  const before = await metric()
  const result = await tab.evaluate(`(${SCENARIOS[name]})()`)
  const after = await metric()
  const counted = await tab.evaluate(() => ({ ...window.__bench, filters: document.querySelectorAll('svg[data-tobiglass-defs] filter').length }))
  await context.close()
  if (errors.length) throw new Error(`${name}: ${errors.join('; ')}`)
  return { ...result, script: (after.ScriptDuration - before.ScriptDuration) * 1000, task: (after.TaskDuration - before.TaskDuration) * 1000, ...counted }
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

const browser = await chromium.launch()
const rows = []
for (const scenario of Object.keys(SCENARIOS)) {
  for (const target of targets) {
    const runs = []
    // 번들을 번갈아 재지 않으면 기계의 열·캐시가 한쪽에 몰린다: 시나리오마다 새 컨텍스트
    for (let i = 0; i < RUNS; i++) runs.push(await measure(browser, target.path, scenario))
    const pick = (key) => (runs[0][key] === undefined ? undefined : median(runs.map((r) => r[key])))
    rows.push({ scenario, target: target.name, ms: pick('ms'), sync: pick('sync'), task: pick('task'), encodes: pick('encodes'), kb: pick('bytes') / 1024, filters: pick('filters') })
  }
}
await browser.close()

const fmt = (v, digits = 1) => (v === undefined ? '' : v.toFixed(digits))
const lines = [
  `Medians of ${RUNS} runs, headless Chromium. ms = until the glass refracts (attach) or summed frame work (resize); sync = time inside attachGlass; task = main-thread task time; encodes and kB = PNG maps made.`,
  '',
  '| scenario | build | ms | sync ms | task ms | encodes | map kB | filters |',
  '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |',
  ...rows.map((r) => `| ${r.scenario} | ${r.target} | ${fmt(r.ms)} | ${fmt(r.sync)} | ${fmt(r.task)} | ${fmt(r.encodes, 0)} | ${fmt(r.kb)} | ${fmt(r.filters, 0)} |`),
]
const table = lines.join('\n')
console.log(table)
writeFileSync('bench-result.json', JSON.stringify(rows, null, 2))
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Benchmark\n\n${table}\n`)
