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
  // 두 번째 유리부터의 비용: 작은 유리 하나로 JIT·SVG 정의·첫 레이아웃을 데운 뒤, 처음 보는 모양의 큰 면을 붙인다
  'attach 900x500 warm': async () => {
    const warm = document.createElement('div')
    warm.className = 'g'
    warm.style.cssText += 'width:120px;height:44px;border-radius:22px'
    document.body.appendChild(warm)
    await TobiGlass.attachGlass(warm).ready
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)))
    const el = document.createElement('div')
    el.className = 'g'
    el.style.cssText += 'top:100px;width:900px;height:500px;border-radius:40px'
    document.body.appendChild(el)
    const t = performance.now()
    const handle = TobiGlass.attachGlass(el)
    const sync = performance.now() - t
    await handle.ready
    while (!/url\(/.test(el.style.backdropFilter)) await new Promise((r) => setTimeout(r, 1))
    return { ms: performance.now() - t, sync }
  },
  // 메인 스레드가 다 데워진 뒤의 비용: 처음 보는 큰 면을 한 번 붙여 같은 코드 경로를 데운 뒤, 또 다른 큰 면을 붙인다
  'attach 900x500 hot': async () => {
    const warm = document.createElement('div')
    warm.className = 'g'
    warm.style.cssText += 'width:820px;height:460px;border-radius:36px'
    document.body.appendChild(warm)
    await TobiGlass.attachGlass(warm).ready
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)))
    const el = document.createElement('div')
    el.className = 'g'
    el.style.cssText += 'top:100px;width:900px;height:500px;border-radius:40px'
    document.body.appendChild(el)
    const t = performance.now()
    const handle = TobiGlass.attachGlass(el)
    const sync = performance.now() - t
    await handle.ready
    while (!/url\(/.test(el.style.backdropFilter)) await new Promise((r) => setTimeout(r, 1))
    return { ms: performance.now() - t, sync }
  },
  // 같은 모양의 버튼 100개: 맵 캐시가 맞을 때 유리 하나에 드는 시간 (ms·sync는 100개로 나눈 값)
  'attach 100 same, per glass': async () => {
    const els = []
    for (let i = 0; i < 100; i++) {
      const el = document.createElement('div')
      el.className = 'g'
      el.style.cssText += `left:${20 + (i % 10) * 130}px;top:${20 + Math.floor(i / 10) * 60}px;width:120px;height:44px;border-radius:22px`
      document.body.appendChild(el)
      els.push(el)
    }
    const t = performance.now()
    const handles = els.map((el) => TobiGlass.attachGlass(el))
    const sync = performance.now() - t
    await Promise.all(handles.map((h) => h.ready))
    return { ms: (performance.now() - t) / 100, sync: sync / 100 }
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
  // 측정을 먼저 켜야 페이지를 여는 동안의 작업(load)이 잡힌다
  const cdp = await context.newCDPSession(tab)
  await cdp.send('Performance.enable')
  await tab.goto(pathToFileURL(join(dir, 'index.html')).href)
  const metric = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]))
  const before = await metric()
  const result = await tab.evaluate(`(${SCENARIOS[name]})()`)
  const after = await metric()
  const counted = await tab.evaluate(() => ({ ...window.__bench, filters: document.querySelectorAll('svg[data-tobiglass-defs] filter').length }))
  await context.close()
  if (errors.length) throw new Error(`${name}: ${errors.join('; ')}`)
  // load = 페이지를 여는 동안의 메인 스레드 작업 (번들 읽기·컴파일 포함): 컴파일을 앞당긴 비용이 여기 드러난다
  return { ...result, load: before.TaskDuration * 1000, script: (after.ScriptDuration - before.ScriptDuration) * 1000, task: (after.TaskDuration - before.TaskDuration) * 1000, ...counted }
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

const browser = await chromium.launch()

// BENCH_PROFILE=번들이름: 그 번들로 시나리오들을 V8 CPU 프로파일러로 찍어 자기 시간이 큰 함수를 보여 준다.
// 이름을 읽으려면 압축하지 않은 번들을 넘긴다 (CI는 esbuild로 따로 만든다)
async function profile(bundle, name, browser) {
  const dir = mkdtempSync(join(tmpdir(), 'tobiglass-prof-'))
  writeFileSync(join(dir, 'index.html'), page(bundle))
  const self = new Map()
  let total = 0
  for (let i = 0; i < RUNS; i++) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const tab = await context.newPage()
    await tab.goto(pathToFileURL(join(dir, 'index.html')).href)
    const cdp = await context.newCDPSession(tab)
    await cdp.send('Profiler.enable')
    await cdp.send('Profiler.setSamplingInterval', { interval: 20 })
    await cdp.send('Profiler.start')
    await tab.evaluate(`(${SCENARIOS[name]})()`)
    const { profile: p } = await cdp.send('Profiler.stop')
    await context.close()
    // 샘플 사이 간격(µs)을 그 샘플이 가리키는 노드의 자기 시간으로 더한다
    const nodes = new Map(p.nodes.map((n) => [n.id, n]))
    p.samples.forEach((id, k) => {
      const n = nodes.get(id)
      const f = n.callFrame
      if (f.functionName === '(idle)' || f.functionName === '(program)') return
      const key = `${f.functionName || '(anonymous)'} ${f.url ? f.url.split('/').pop() + ':' + (f.lineNumber + 1) : ''}`.trim()
      const dt = (p.timeDeltas[k] ?? 0) / 1000
      self.set(key, (self.get(key) ?? 0) + dt)
      total += dt
    })
  }
  // 브라우저 쪽 시간: 스타일·레이아웃·GC·이미지 해석 등 Blink 이벤트별 합 (같은 시나리오를 한 번 더 돌린다)
  const blink = new Map()
  // 그림 요청 하나하나: 주소 길이와 걸린 시간 (요청 수·바이트 중 무엇이 비싼지 본다)
  const requests = []
  for (let i = 0; i < RUNS; i++) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const tab = await context.newPage()
    await tab.goto(pathToFileURL(join(dir, 'index.html')).href)
    await browser.startTracing(tab, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'v8', 'blink', 'disabled-by-default-v8.compile'] })
    await tab.evaluate(`(${SCENARIOS[name]})()`)
    const trace = JSON.parse((await browser.stopTracing()).toString())
    await context.close()
    // 렌더러 메인 스레드만 더한다 (다른 스레드의 일은 이름 뒤에 표시)
    let seen = 0
    const main = new Set((trace.traceEvents ?? []).filter((e) => e.ph === 'M' && e.name === 'thread_name' && e.args?.name === 'CrRendererMain').map((e) => `${e.pid}:${e.tid}`))
    for (const e of trace.traceEvents ?? []) {
      if (e.ph !== 'X' || !e.dur) continue
      if (e.name === 'ResourceFetcher::requestResource') {
        const url = String(e.args?.url ?? e.args?.data?.url ?? '')
        // 문서의 첫 요청은 따로 센다 (처음 한 번 드는 준비 비용이 섞인다)
        const kind = url.slice(0, url.indexOf(',') > 0 ? Math.min(url.indexOf(','), 30) : 30)
        requests.push({ kind: seen++ === 0 ? `${kind} (first)` : kind, length: url.length, ms: e.dur / 1000 })
      }
      if (!/^(UpdateLayoutTree|Layout|RecalculateStyles|ParseAuthorStyleSheet|Decode|ImageDecodeTask|PaintImage|MinorGC|MajorGC|V8\.GC\w*|V8\.Compile\w*|v8\.compile|V8\.ParseFunctions|Paint|PrePaint|Layerize|UpdateLayer|HitTest|ResourceFetcher::requestResource|EvaluateScript|FunctionCall|v8\.callFunction|ScheduleStyleRecalculation|InvalidateLayout)$/.test(e.name)) continue
      const key = main.has(`${e.pid}:${e.tid}`) ? e.name : `${e.name} (other threads)`
      blink.set(key, (blink.get(key) ?? 0) + e.dur / 1000)
    }
  }
  const blinkTop = [...blink].sort((a, b) => b[1] - a[1]).slice(0, 15)
  const top = [...self].sort((a, b) => b[1] - a[1]).slice(0, 25)
  return [
    `Profile of "${name}" (${RUNS} runs, self time per run, ms; total ${(total / RUNS).toFixed(2)})`,
    '',
    '| function | ms |',
    '| --- | ---: |',
    ...top.map(([k, v]) => `| ${k.replace(/\|/g, '/')} | ${(v / RUNS).toFixed(2)} |`),
    '',
    `Browser trace events of "${name}" (total duration per run, ms; nested events overlap)`,
    '',
    '| event | ms |',
    '| --- | ---: |',
    ...blinkTop.map(([k, v]) => `| ${k} | ${(v / RUNS).toFixed(2)} |`),
    '',
    `Picture requests of "${name}" per run, grouped by kind (count, total ms, mean URL length)`,
    '',
    '| kind | count | ms | mean ms | mean length |',
    '| --- | ---: | ---: | ---: | ---: |',
    ...[...Map.groupBy(requests, (r) => r.kind)].map(([k, list]) => {
      const ms = list.reduce((a, r) => a + r.ms, 0)
      return `| ${k || '(no url)'} | ${(list.length / RUNS).toFixed(1)} | ${(ms / RUNS).toFixed(2)} | ${(ms / list.length).toFixed(3)} | ${Math.round(list.reduce((a, r) => a + r.length, 0) / list.length)} |`
    }),
  ].join('\n')
}

const rows = []
const measured = targets.filter((t) => t.name !== process.env.BENCH_PROFILE)
for (const scenario of Object.keys(SCENARIOS)) {
  // 번들을 한 번씩 번갈아 잰다: 기계가 느려지거나 빨라지는 흐름이 한쪽에 몰리지 않는다. 매번 새 컨텍스트
  const runs = measured.map(() => [])
  for (let i = 0; i < RUNS; i++) for (const [k, target] of measured.entries()) runs[k].push(await measure(browser, target.path, scenario))
  for (const [k, target] of measured.entries()) {
    const pick = (key) => (runs[k][0][key] === undefined ? undefined : median(runs[k].map((r) => r[key])))
    rows.push({ scenario, target: target.name, ms: pick('ms'), sync: pick('sync'), task: pick('task'), load: pick('load'), encodes: pick('encodes'), kb: pick('bytes') / 1024, filters: pick('filters') })
  }
}
await browser.close()

const fmt = (v, digits = 1) => (v === undefined ? '' : v.toFixed(digits))
const lines = [
  `Medians of ${RUNS} runs, headless Chromium. ms = until the glass refracts (attach) or summed frame work (resize); sync = time inside attachGlass; task = main-thread task time of the scenario; load = main-thread task time while the page opened (reading and compiling the bundle); encodes and kB = PNG maps made.`,
  '',
  '| scenario | build | ms | sync ms | task ms | load ms | encodes | filters |',
  '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |',
  ...rows.map((r) => `| ${r.scenario} | ${r.target} | ${fmt(r.ms)} | ${fmt(r.sync)} | ${fmt(r.task)} | ${fmt(r.load)} | ${fmt(r.encodes, 0)} | ${fmt(r.filters, 0)} |`),
]
const table = lines.join('\n')
console.log(table)
writeFileSync('bench-result.json', JSON.stringify(rows, null, 2))
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Benchmark\n\n${table}\n`)

const profiled = targets.find((t) => t.name === process.env.BENCH_PROFILE)
if (profiled) {
  const browser2 = await chromium.launch()
  const out = []
  for (const name of ['attach 900x500', 'attach 900x500 hot', 'attach 100 same, per glass']) out.push(await profile(profiled.path, name, browser2))
  await browser2.close()
  const text = out.join('\n\n')
  console.log('\n' + text)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n${text}\n`)
}
