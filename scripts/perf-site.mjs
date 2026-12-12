// 사이트 성능 측정: 첫 진입(그림이 뜨기까지, 메인 스레드 긴 작업)과 스크롤(프레임 간격)을 잰다.
// 쓰임: node scripts/perf-site.mjs [이름=사이트 폴더 ...]   (기본: head=_site)
// CI의 perf 작업이 main과 이 브랜치의 _site를 같은 기계에서 번갈아 잰다.
// 헤드리스 Chromium은 GPU가 없어 합성(backdrop-filter)을 CPU로 그린다: 절대 값은 실제 기기보다 크지만,
// 같은 기계에서 잰 두 사이트와 변형(유리 끔, 움직임 끔 …)의 차이는 원인을 가린다.
// 결과는 job 로그의 `PERF_JSON {…}` 한 줄과 job summary 표로 남는다.
import { appendFileSync, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join, normalize, resolve } from 'node:path'

import { chromium } from 'playwright'
import { decodePng, diffRatio } from '../e2e/lib/png.mjs'

const RUNS = Number(process.env.PERF_RUNS ?? 3)
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png' }

const sites = (process.argv.slice(2).length ? process.argv.slice(2) : ['head=_site']).map((arg) => {
  const [name, dir] = arg.includes('=') ? arg.split('=') : ['head', arg]
  return { name, root: resolve(dir) + '/' }
})

// 기기: 노트북(배율 2)과 폰(배율 3). 배율이 크면 같은 면도 화소가 늘어 합성 비용이 커진다
const DEVICES = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
}

// 원인 가리기: 사이트는 그대로 두고 HTML에 CSS 한 조각만 넣는다
const VARIANTS = {
  base: '',
  // 유리의 backdrop-filter를 모두 뗀다 (틴트·그림자는 남는다): 굴절 합성 비용
  'no-glass': '[data-tobiglass]{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
  // 색 분산(채널마다 굴절 세 번)을 끈다: 유리를 붙이기 전에 읽히도록 !important
  'no-dispersion': '[data-glass],[data-tobiglass]{--glass-dispersion:0!important}',
  // 무대 뒤 배경을 계속 움직인다 (마우스를 무대에 올린 상태와 같다)
  'scene-motion': '.stage .scene,.stage .scene *{animation-play-state:running!important}',
  // 필터 사슬을 한 단계씩 뺀다: 흐림, 채도·밝기, 굴절(흐림만 남김)
  'no-blur': '[data-glass],[data-tobiglass]{--glass-blur:0!important}',
  // 굴절만 뺀다 (깊이 0이면 굴절 필터 없이 흐림·채도·밝기만 건다)
  'no-refract': '[data-glass],[data-tobiglass]{--glass-depth:0!important}',
  // 테두리 빛과 그림자를 뗀다 (필터가 아닌 칠하기 비용)
  // 유리 안의 유리에서 필터를 뗀다: 바깥 유리가 backdrop root라 안쪽은 바깥 유리의 틴트만 굽힌다 (보이는 차이가 작을 것)
  'no-nested': '[data-tobiglass] [data-tobiglass]{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
  'no-paint': '[data-glass],[data-tobiglass]{--glass-specular:0!important;--glass-shadow:none!important}',
}

// 재는 페이지: [이름, 경로, 쓸 변형들]
const PAGES = [
  ['home', 'index.html', ['base', 'no-glass', 'no-dispersion', 'scene-motion']],
  ['components', 'components/', ['base']],
  ['component', 'components/switch/', ['base']],
  ['gallery', 'templates/', ['base']],
  // 유리가 가장 많은 템플릿 둘
  ['tpl-order-history', 'templates/133-order-history.html', ['base', 'no-glass', 'no-refract', 'no-blur', 'no-nested']],
  ['tpl-hero-search', 'templates/169-hero-search.html', ['base', 'no-nested']],
]

// 합성·그리기 비용: 추적에서 스레드마다 최상위 작업 시간을 더한다 (ms). 렌더러 메인, 렌더러 합성기, viz(GPU 프로세스의 합성기), GPU 메인, 래스터
const THREADS = { CrRendererMain: 'main', CompositorTileWorker: 'raster', Compositor: 'compositor', VizCompositorThread: 'viz', CrGpuMain: 'gpu' }
const TOP = new Set(['ThreadControllerImpl::RunTask', 'ThreadPool_RunTask', 'TaskGraphRunner::RunTask'])
function threadTime(buffer) {
  const events = JSON.parse(buffer.toString()).traceEvents ?? []
  const names = new Map()
  for (const e of events) if (e.ph === 'M' && e.name === 'thread_name') names.set(e.pid + ':' + e.tid, e.args?.name ?? '')
  const out = { main: 0, compositor: 0, viz: 0, gpu: 0, raster: 0 }
  // 작업 안에 든 작업은 세지 않는다: 스레드마다 시각 순으로 보며 앞 작업이 끝나기 전에 시작한 것은 건너뛴다
  const ends = new Map()
  const top = events.filter((e) => e.ph === 'X' && TOP.has(e.name) && e.dur).sort((a, b) => a.ts - b.ts)
  for (const e of top) {
    const thread = e.pid + ':' + e.tid
    if (e.ts < (ends.get(thread) ?? -Infinity)) continue
    ends.set(thread, e.ts + e.dur)
    const name = names.get(thread) ?? ''
    // 'Compositor'는 이름 전체가 같을 때만: 'CompositorTileWorker1'은 래스터다
    const key = Object.keys(THREADS).find((t) => (t === 'Compositor' ? name === t : name.startsWith(t)))
    if (key) out[THREADS[key]] += e.dur / 1000
  }
  return out
}
const perSecond = (t, ms) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, round((v * 1000) / Math.max(1, ms))]))

function serve(root) {
  const server = createServer((req, res) => {
    let path
    try {
      path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[/\\]+/, '')
    } catch {
      return res.writeHead(400).end()
    }
    const file = join(root, path.endsWith('/') || path === '' ? path + 'index.html' : path)
    if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) return res.writeHead(404).end()
    res.writeHead(200, { 'content-type': TYPES[file.split('.').pop()] ?? 'application/octet-stream' }).end(readFileSync(file))
  })
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)))
}

// 페이지보다 먼저 도는 관찰자: 그림, 긴 작업, 레이아웃 이동, 프레임 시각
const OBSERVE = () => {
  const p = (window.__perf = { fcp: 0, lcp: 0, cls: 0, tasks: [], frames: [] })
  const watch = (type, take) => {
    try {
      new PerformanceObserver((list) => list.getEntries().forEach(take)).observe({ type, buffered: true })
    } catch {}
  }
  watch('paint', (e) => e.name === 'first-contentful-paint' && (p.fcp = e.startTime))
  watch('largest-contentful-paint', (e) => (p.lcp = e.startTime))
  watch('layout-shift', (e) => !e.hadRecentInput && (p.cls += e.value))
  watch('longtask', (e) => p.tasks.push([e.startTime, e.duration]))
  const tick = (t) => {
    p.frames.push(t)
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

const quantile = (list, q) => {
  if (!list.length) return 0
  const sorted = [...list].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))]
}
const median = (list) => quantile(list, 0.5)
const round = (v) => Math.round(v * 10) / 10

/** 프레임 시각 목록에서 [from, to) 사이 간격의 통계. 16.7ms를 넘는 간격마다 놓친 프레임을 센다. */
function frameStats(frames, from, to) {
  const gaps = []
  for (let i = 1; i < frames.length; i++) if (frames[i - 1] >= from && frames[i] <= to) gaps.push(frames[i] - frames[i - 1])
  const span = gaps.reduce((a, b) => a + b, 0)
  const dropped = gaps.reduce((n, g) => n + Math.max(0, Math.round(g / (1000 / 60)) - 1), 0)
  return { fps: span ? round((gaps.length * 1000) / span) : 0, p50: round(median(gaps)), p95: round(quantile(gaps, 0.95)), max: round(Math.max(0, ...gaps)), dropped, frames: gaps.length }
}

async function measure(origin, device, path, css) {
  const context = await browser.newContext({ ...DEVICES[device], colorScheme: 'dark' })
  const page = await context.newPage()
  if (css)
    await page.route(origin + '/' + path, async (route) => {
      const response = await route.fetch()
      const body = (await response.text()).replace('</head>', () => `<style>${css}</style></head>`)
      await route.fulfill({ response, body })
    })
  await page.addInitScript(OBSERVE)
  const cdp = await context.newCDPSession(page)
  await cdp.send('Performance.enable')
  const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]))

  // ── 첫 진입: 그림이 뜨고 유리가 다 붙을 때까지, 그리고 3초 동안의 프레임 ──
  const start = Date.now()
  await page.goto(origin + '/' + path, { waitUntil: 'load' })
  const loadMs = Date.now() - start
  await page.waitForTimeout(3000)
  const load = await page.evaluate(() => {
    const p = window.__perf
    const glass = document.querySelectorAll('[data-tobiglass]')
    const refract = [...glass].filter((g) => /url\(/.test(getComputedStyle(g).backdropFilter))
    // 화면 안에 있는 굴절 유리의 면적 (화면 넓이 대비)
    const area = refract.reduce((sum, g) => {
      const r = g.getBoundingClientRect()
      const w = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0))
      const h = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0))
      return sum + w * h
    }, 0)
    const blocking = p.tasks.reduce((sum, [, d]) => sum + Math.max(0, d - 50), 0)
    return {
      fcp: p.fcp,
      lcp: p.lcp,
      cls: p.cls,
      tbt: blocking,
      longest: Math.max(0, ...p.tasks.map(([, d]) => d)),
      tasks: p.tasks.length,
      glass: glass.length,
      refracting: refract.length,
      // 다른 굴절 유리 안에 든 굴절 유리
      nested: refract.filter((g) => refract.some((o) => o !== g && o.contains(g))).length,
      visibleArea: area / (innerWidth * innerHeight),
      frames: p.frames.slice(),
      height: document.documentElement.scrollHeight,
    }
  })
  const enter = frameStats(load.frames, load.fcp || 0, Infinity)
  // 보이는 모습: 변형이 그림을 얼마나 바꾸는지 base와 견준다
  const shot = await page.screenshot()

  // ── 머무름: 화면 가운데(홈은 유리 무대)를 띄워 두고 2초 동안 합성 비용 ──
  await page.evaluate(() => (document.querySelector('#try') ?? document.body).scrollIntoView({ block: 'start', behavior: 'instant' }))
  await page.waitForTimeout(500)
  await browser.startTracing(page, { categories: ['toplevel', '__metadata'] })
  const idleFrom = await page.evaluate(() => performance.now())
  await page.waitForTimeout(2000)
  const idleTo = await page.evaluate(() => performance.now())
  const idleFrames = await page.evaluate(() => window.__perf.frames.slice())
  const idle = { ...frameStats(idleFrames, idleFrom, idleTo), busy: perSecond(threadTime(await browser.stopTracing()), idleTo - idleFrom) }

  // ── 화면 밖: 유리 무대가 화면 바로 위로 벗어난 자리(아직 한 화면 여유 안)에서 2초. 보이지 않는 유리가 비용을 내는지 ──
  let offscreen = null
  if (await page.evaluate(() => !!document.querySelector('#try'))) {
    await page.evaluate(() => scrollTo({ top: document.querySelector('#try').getBoundingClientRect().bottom + scrollY + 40, behavior: 'instant' }))
    await page.waitForTimeout(500)
    await browser.startTracing(page, { categories: ['toplevel', '__metadata'] })
    const from = await page.evaluate(() => performance.now())
    await page.waitForTimeout(2000)
    const to = await page.evaluate(() => performance.now())
    offscreen = { busy: perSecond(threadTime(await browser.stopTracing()), to - from) }
  }
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  await page.waitForTimeout(300)

  // ── 스크롤: 실제 입력처럼(합성기 스크롤) 초당 1500px로 끝까지 내려갔다 올라오기를 2.5초 넘을 때까지 ──
  // 짧은 페이지는 한 번 내려가면 몇 프레임뿐이라 스크롤 시작의 한 프레임이 수치를 좌우한다
  const before = await metrics()
  await browser.startTracing(page, { categories: ['toplevel', '__metadata'] })
  const scroll = await page.evaluate(async () => {
    const p = window.__perf
    const from = performance.now()
    const tasksBefore = p.tasks.length
    const distance = Math.max(0, document.documentElement.scrollHeight - innerHeight)
    const stroke = (down) =>
      new Promise((done) => {
        const bench = window.chrome?.gpuBenchmarking
        if (bench?.smoothScrollBy) bench.smoothScrollBy(distance, done, innerWidth / 2, innerHeight / 2, 0, down ? 'down' : 'up', 1500)
        else {
          // 대체: 프레임마다 조금씩 (메인 스레드 스크롤)
          const step = () => {
            scrollBy(0, down ? 25 : -25)
            if (down ? scrollY + innerHeight >= document.documentElement.scrollHeight - 1 : scrollY <= 0) done()
            else requestAnimationFrame(step)
          }
          step()
        }
      })
    if (distance > 0) for (let down = true; performance.now() - from < 2500; down = !down) await stroke(down)
    const to = performance.now()
    const tasks = p.tasks.slice(tasksBefore)
    return { from, to, frames: p.frames.filter((t) => t >= from - 1 && t <= to + 1), tbt: tasks.reduce((s, [, d]) => s + Math.max(0, d - 50), 0), longest: Math.max(0, ...tasks.map(([, d]) => d)) }
  })
  const scrollBusy = perSecond(threadTime(await browser.stopTracing()), scroll.to - scroll.from)
  const after = await metrics()
  const moving = frameStats(scroll.frames, scroll.from, scroll.to)
  await context.close()
  const result = {
    loadMs,
    fcp: round(load.fcp),
    lcp: round(load.lcp),
    cls: Math.round(load.cls * 1000) / 1000,
    tbt: round(load.tbt),
    longestTask: round(load.longest),
    glass: load.glass,
    refracting: load.refracting,
    nested: load.nested,
    visibleArea: Math.round(load.visibleArea * 100) / 100,
    enter,
    idle,
    offscreen,
    scroll: { ...moving, busy: scrollBusy, ms: round(scroll.to - scroll.from), tbt: round(scroll.tbt), longestTask: round(scroll.longest) },
    // 메인 스레드 시간 (초 단위 누계의 차: 스크롤 동안)
    scrollMain: {
      script: round((after.ScriptDuration - before.ScriptDuration) * 1000),
      layout: round((after.LayoutDuration - before.LayoutDuration) * 1000),
      style: round((after.RecalcStyleDuration - before.RecalcStyleDuration) * 1000),
      task: round((after.TaskDuration - before.TaskDuration) * 1000),
    },
  }
  // 사진은 중앙값에 넣지 않는다 (열거되지 않는 속성)
  return Object.defineProperty(result, 'shot', { value: shot })
}

/** 여러 번 잰 값의 중앙값 (숫자는 값마다, 객체는 안으로). */
function combine(runs) {
  const first = runs[0]
  if (typeof first === 'number') return round(median(runs))
  if (first && typeof first === 'object') return Object.fromEntries(Object.keys(first).map((k) => [k, combine(runs.map((r) => r[k]))]))
  return first
}

// PERF_GPU=1: GPU가 있는 기계에서 직접 돌릴 때 하드웨어로 합성한다. CI 리눅스 러너는 소프트웨어 합성이라 필터 비용이 부풀려진다
// (macOS 러너의 가상 GPU는 유리 없이도 20~30 fps라 쓸 수 없었다)
const gpu = process.env.PERF_GPU === '1'
const browser = await chromium.launch({
  ...(gpu ? { channel: 'chromium' } : {}),
  args: ['--enable-gpu-benchmarking', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', ...(gpu ? ['--enable-gpu', '--ignore-gpu-blocklist', `--use-angle=${{ darwin: 'metal', win32: 'd3d11' }[process.platform] ?? 'default'}`] : [])],
})
// 무엇으로 그렸는지 남긴다: WebGL이 알려 주는 렌더러 이름과 합성이 하드웨어인지
{
  const page = await browser.newPage()
  await page.goto('about:blank')
  const renderer = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl')
    const info = gl && gl.getExtension('WEBGL_debug_renderer_info')
    return gl ? String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : 'no webgl'
  })
  console.log('PERF_RENDERER ' + renderer)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `Renderer: ${renderer}\n\n`)
  await page.close()
}
// PERF_PAGES=home,tpl-order-history: 이 페이지만 잰다
const only = process.env.PERF_PAGES ? new Set(process.env.PERF_PAGES.split(',').map((p) => p.trim()).filter(Boolean)) : null
for (const name of only ?? []) if (!PAGES.some(([page]) => page === name)) throw new Error(`PERF_PAGES: no page named ${name}`)
const results = []
const baseShots = new Map()
try {
  // 사이트를 번갈아 잰다: 기계의 들쭉날쭉함이 한쪽에만 몰리지 않게
  const servers = await Promise.all(sites.map((s) => serve(s.root)))
  const origins = servers.map((s) => 'http://127.0.0.1:' + s.address().port)
  for (const device of Object.keys(DEVICES)) {
    for (const [page, path, variants] of PAGES) {
      if (only && !only.has(page)) continue
      for (const variant of device === 'desktop' ? variants : ['base']) {
        const runs = sites.map(() => [])
        for (let i = 0; i < RUNS; i++)
          for (let s = 0; s < sites.length; s++) {
            if (!existsSync(join(sites[s].root, path.endsWith('/') ? path + 'index.html' : path))) continue
            runs[s].push(await measure(origins[s], device, path, VARIANTS[variant]))
          }
        sites.forEach((site, s) => {
          if (!runs[s].length) return
          const result = { site: site.name, device, page, variant, ...combine(runs[s]) }
          // 첫 화면이 base와 얼마나 다른지 (화소 %, 채널 차이 24 초과). base 자신은 0
          const key = `${site.name}|${device}|${page}`
          const image = decodePng(runs[s][0].shot)
          if (variant === 'base') baseShots.set(key, image)
          const base = baseShots.get(key)
          result.look = base && base.width === image.width && base.height === image.height ? Math.round(diffRatio(base, image) * 10000) / 100 : null
          results.push(result)
          console.log(
            `${site.name.padEnd(6)} ${device.padEnd(7)} ${page.padEnd(10)} ${variant.padEnd(15)} ` +
              `fcp ${result.fcp} lcp ${result.lcp} tbt ${result.tbt} | enter fps ${result.enter.fps} p95 ${result.enter.p95} | ` +
              `scroll fps ${result.scroll.fps} p95 ${result.scroll.p95} max ${result.scroll.max} dropped ${result.scroll.dropped} busy/s ${JSON.stringify(result.scroll.busy)} | ` +
              `idle fps ${result.idle.fps} busy/s ${JSON.stringify(result.idle.busy)} | offscreen busy/s ${JSON.stringify(result.offscreen?.busy)} | glass ${result.refracting}/${result.glass} nested ${result.nested} | look ${result.look}%`,
          )
        })
      }
    }
  }
  for (const server of servers) server.close()
} finally {
  await browser.close()
}

writeFileSync('perf-result.json', JSON.stringify(results, null, 2))
console.log('PERF_JSON ' + JSON.stringify(results))

if (process.env.GITHUB_STEP_SUMMARY) {
  const rows = results.map(
    (r) =>
      `| ${r.site} | ${r.device} | ${r.page} | ${r.variant} | ${r.fcp} / ${r.lcp} | ${r.tbt} | ${r.enter.fps} (p95 ${r.enter.p95}) | ${r.scroll.fps} (p95 ${r.scroll.p95}, max ${r.scroll.max}) | ${r.scroll.dropped} | ${r.scroll.busy.viz + r.scroll.busy.gpu + r.scroll.busy.raster} | ${r.idle.busy.viz + r.idle.busy.gpu + r.idle.busy.raster} | ${r.refracting}/${r.glass} (${r.nested} nested) | ${r.look ?? ''} |`,
  )
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    `### Site performance (headless Chromium, ${gpu ? 'GPU compositing requested, see Renderer' : 'software compositing'}, median of ${RUNS})\n\n` +
      '| site | device | page | variant | FCP / LCP ms | TBT ms | first 3 s fps | scroll fps | dropped | scroll draw ms/s | idle draw ms/s | refracting/glass | look vs base, % px |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |\n' +
      rows.join('\n') +
      '\n',
  )
}
