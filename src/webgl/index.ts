import { clamp, fitRadii, type Radii } from '../core/math'
import { displacementCurve, type Profile } from '../core/optics'
import { paintPage } from './paint'
import { Renderer } from './renderer'
import { needsCapture, nextAllowed, scrollCaptures, shift, withMargin, type Rect } from './schedule'
import { CURVE_SAMPLES } from './shader'

// 굴절을 그리지 못하는 엔진(Safari, Firefox)의 유리: 유리 뒤 영역을 캔버스 2D로 다시 그리고(paint.ts),
// 공유 WebGL2 문맥 하나로 유리마다 굴절시켜(renderer.ts) 유리 안 맨 아래 캔버스에 넣는다.
// 다시 찍는 때는 정해져 있다 (schedule.ts의 TRIGGERS): 매 프레임 찍지 않는다. 예외는 `data-glass-source`로
// 밝힌 재생 중인 video와 canvas뿐이다. 그림은 문서 좌표로 두어 문서가 스크롤하면 자리만 옮긴다.
// 코어 번들에 들어가지 않고, 필요할 때 따로 불러온다.

export interface TrackParams {
  bevel: number
  depth: number
  ior: number
  profile: Profile
  blur: number
  saturate: number
  brightness: number
  dispersion: number
  specular: number
  light: number
}

export interface TrackEvents {
  /** 이 유리의 첫 그림이 나왔다. */
  drawn(): void
  /** 그릴 수 없게 됐다 (문맥을 잃음 등): frost로 물러난다. */
  lost(): void
}

export interface Tracked {
  update(params: TrackParams): void
  stop(): void
}

/** 출력·페이지 그림 해상도 상한 (CSS px 하나의 화소 수). */
const MAX_SCALE = 2
/** 페이지 그림 최대 화소 수: 넘으면 해상도를 낮춘다. */
const PAGE_BUDGET = 8_000_000
/** 유리 하나 출력 최대 화소 수. */
const GLASS_BUDGET = 4_000_000

let renderer: Renderer | null | undefined
let failures = 0
const entries = new Set<Entry>()

/** 이 엔진에서 WebGL2 굴절을 그릴 수 있는지 (문맥을 한 번 만들어 본다). */
export function supported(): boolean {
  return !!context()
}

function context(): Renderer | null {
  if (renderer === undefined) {
    renderer = failures < 3 ? Renderer.create(lose) : null
    if (renderer) failures++
  }
  return renderer
}

function lose(): void {
  renderer = undefined
  captured = null
  pinned = false
  for (const entry of [...entries]) entry.events.lost()
}

class Entry implements Tracked {
  readonly host: HTMLElement
  readonly events: TrackEvents
  params: TrackParams
  readonly canvas: HTMLCanvasElement
  private readonly output: CanvasRenderingContext2D | null
  private readonly saved: [string, string]
  drawn = false
  /** 마지막으로 그린 입력 (같으면 다시 그리지 않는다). */
  key = ''

  constructor(host: HTMLElement, params: TrackParams, events: TrackEvents) {
    this.host = host
    this.params = params
    this.events = events
    const canvas = document.createElement('canvas')
    canvas.setAttribute('data-tobiglass-canvas', '')
    canvas.setAttribute('aria-hidden', 'true')
    // 안쪽 상자를 덮는 맨 아래 층: 내용보다 아래, 유리 자신의 배경(틴트)보다 위다. 틴트와 테두리 빛은 셰이더가 함께 그린다
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;border:0;border-radius:inherit;display:block;pointer-events:none;z-index:-1'
    this.canvas = canvas
    this.output = canvas.getContext('2d')
    const s = host.style
    this.saved = [s.getPropertyValue('position'), s.getPropertyValue('isolation')]
    // 캔버스가 이 요소 기준으로 자리 잡고, z-index:-1이 이 요소 밖(페이지 뒤)으로 빠지지 않게 한다
    if (getComputedStyle(host).position === 'static') s.setProperty('position', 'relative')
    s.setProperty('isolation', 'isolate')
    ;(host.shadowRoot ?? host).prepend(canvas)
    watch(host)
  }

  update(params: TrackParams): void {
    this.params = params
    schedule(false)
  }

  stop(): void {
    if (!entries.delete(this)) return
    this.canvas.remove()
    const s = this.host.style
    const [position, isolation] = this.saved
    if (position) s.setProperty('position', position)
    else s.removeProperty('position')
    if (isolation) s.setProperty('isolation', isolation)
    else s.removeProperty('isolation')
    if (!entries.size) unwatch()
  }

  /** 방금 그린 WebGL 그림을 이 캔버스로 옮긴다 (GPU 안에서 복사, 같은 화소 그대로). */
  show(source: OffscreenCanvas): void {
    const out = this.output
    if (!out) return
    if (this.canvas.width !== source.width) this.canvas.width = source.width
    if (this.canvas.height !== source.height) this.canvas.height = source.height
    out.globalCompositeOperation = 'copy'
    out.drawImage(source, 0, 0)
    if (!this.drawn) {
      this.drawn = true
      this.events.drawn()
    }
  }
}

/** 요소를 추적해 굴절을 그리기 시작한다. WebGL2가 없거나 캔버스를 넣을 수 없으면 null. */
export function track(host: HTMLElement, params: TrackParams, events: TrackEvents): Tracked | null {
  if (!context()) return null
  const entry = new Entry(host, params, events)
  entries.add(entry)
  schedule(true)
  return entry
}

// ── 다시 찍기 ──────────────────────────────────────────────────────────────────────
// 무엇이 다시 찍기를 부르는지는 schedule.ts에 적었다. 여기서는 이벤트를 듣고 그 결정을 따른다.

let frame = 0
let dirty = false
/** 지금 그림이 덮는 영역 (문서 좌표). */
let captured: Rect | null = null
/** 지금 그림에 고정 요소가 들었는지: 들었으면 문서 스크롤에도 다시 찍는다. */
let pinned = false
/** 다음 찍기를 허락하는 시각: 찍기가 오래 걸리면 그만큼 쉬었다 찍는다. */
let nextCapture = 0
/** 쉬는 동안 걸어 둔 타이머: 하나만 둔다 (여럿이면 쉬고 나서 두 번 찍는다). */
let waiting: ReturnType<typeof setTimeout> | 0 = 0
let safe = false
let page: HTMLCanvasElement | null = null
let mutations: MutationObserver | null = null
const roots = new Set<Node>()
let media: MediaQueryList | null = null
/** 마지막 문서 스크롤의 방향과 시각: 스크롤 중에 찍으면 그쪽으로 여유분을 붙인다. */
let lastScrollY = 0
let direction: -1 | 0 | 1 = 0
let scrolledAt = -Infinity

function schedule(capture: boolean): void {
  if (capture) dirty = true
  if (!frame && entries.size && typeof requestAnimationFrame === 'function') frame = requestAnimationFrame(tick)
}

const recapture = () => schedule(true)

function onScroll(e: Event): void {
  const documentScroll = e.target === document || e.target === document.documentElement
  if (documentScroll) {
    const y = scrollY
    if (y !== lastScrollY) direction = y > lastScrollY ? 1 : -1
    lastScrollY = y
    scrolledAt = performance.now()
  }
  schedule(scrollCaptures(documentScroll, pinned))
}

function onMutations(records: MutationRecord[]): void {
  for (const r of records) {
    const target = r.target as Element
    // 우리가 쓴 것(캔버스, 유리의 style)은 다시 그리기만 하면 된다
    if (target.nodeType === 1 && target.hasAttribute?.('data-tobiglass-canvas')) continue
    if (r.type === 'childList' && [...r.addedNodes, ...r.removedNodes].every((n) => (n as Element).hasAttribute?.('data-tobiglass-canvas'))) continue
    if (r.type === 'attributes' && (r.attributeName === 'style' || r.attributeName?.startsWith('data-tobiglass')) && target.hasAttribute?.('data-tobiglass')) {
      schedule(false)
      continue
    }
    return schedule(true)
  }
}

function observe(root: Node): void {
  if (roots.has(root) || !mutations) return
  roots.add(root)
  mutations.observe(root, { subtree: true, childList: true, attributes: true, characterData: true })
}

function watch(host: HTMLElement): void {
  if (!mutations) {
    mutations = new MutationObserver(onMutations)
    lastScrollY = scrollY
    addEventListener('scroll', onScroll, { capture: true, passive: true })
    addEventListener('resize', recapture, { passive: true })
    for (const type of ['load', 'transitionend', 'animationend', 'visibilitychange']) document.addEventListener(type, recapture, true)
    document.fonts?.addEventListener?.('loadingdone', recapture)
    media = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null
    media?.addEventListener?.('change', recapture)
    observe(document)
  }
  // 섀도 트리 안의 변화는 문서 관찰에 잡히지 않는다
  const root = host.getRootNode()
  if (root !== document) observe(root)
  if (host.shadowRoot) observe(host.shadowRoot)
}

function unwatch(): void {
  mutations?.disconnect()
  mutations = null
  roots.clear()
  removeEventListener('scroll', onScroll, { capture: true })
  removeEventListener('resize', recapture)
  for (const type of ['load', 'transitionend', 'animationend', 'visibilitychange']) document.removeEventListener(type, recapture, true)
  document.fonts?.removeEventListener?.('loadingdone', recapture)
  media?.removeEventListener?.('change', recapture)
  captured = null
  pinned = false
  if (waiting) clearTimeout(waiting)
  waiting = 0
  if (frame) cancelAnimationFrame(frame)
  frame = 0
}

// ── 한 프레임 ──────────────────────────────────────────────────────────────────────

interface Job {
  entry: Entry
  rect: DOMRect
  width: number
  height: number
  inner: [number, number, number, number]
  radii: Radii
  tint: [number, number, number, number]
  curve: Float32Array
  bevel: number
  /** 이 유리가 뒤에서 끌어올 수 있는 거리 (뷰포트 CSS px). */
  reach: number
}

const corner = (value: string, w: number, h: number): number => {
  const first = value.trim().split(/\s+/)[0] ?? '0'
  const n = parseFloat(first) || 0
  return first.endsWith('%') ? (Math.min(w, h) * n) / 100 : n
}

const colors = new Map<string, [number, number, number, number]>()
let probe: CanvasRenderingContext2D | null = null

/** CSS 색을 0–1 RGBA로 (어떤 색 표기든 캔버스가 풀게 한다). */
function rgba(color: string): [number, number, number, number] {
  const hit = colors.get(color)
  if (hit) return hit
  probe ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
  let out: [number, number, number, number] = [0, 0, 0, 0]
  if (probe) {
    probe.clearRect(0, 0, 1, 1)
    probe.fillStyle = '#0000'
    probe.fillStyle = color
    probe.fillRect(0, 0, 1, 1)
    const d = probe.getImageData(0, 0, 1, 1).data
    // 프리멀티플라이 저장에서 반올림된 값을 되돌린다
    const a = d[3]! / 255
    out = a ? [d[0]! / 255, d[1]! / 255, d[2]! / 255, a] : [0, 0, 0, 0]
  }
  if (colors.size > 64) colors.delete(colors.keys().next().value!)
  colors.set(color, out)
  return out
}

function measure(entry: Entry): Job | null {
  const host = entry.host
  if (!host.isConnected) return null
  const width = host.offsetWidth
  const height = host.offsetHeight
  const rect = host.getBoundingClientRect()
  if (width < 1 || height < 1 || rect.right < 0 || rect.bottom < 0 || rect.left > innerWidth || rect.top > innerHeight) return null
  const cs = getComputedStyle(host)
  const radii = fitRadii(width, height, [corner(cs.borderTopLeftRadius, width, height), corner(cs.borderTopRightRadius, width, height), corner(cs.borderBottomRightRadius, width, height), corner(cs.borderBottomLeftRadius, width, height)])
  const p = entry.params
  const bevel = clamp(p.bevel, 0, Math.min(width, height) / 2)
  const full = displacementCurve({ bevel, depth: p.depth, ior: p.ior, profile: p.profile }, CURVE_SAMPLES)
  const zoom = Math.max(rect.width / width, rect.height / height)
  return {
    entry,
    rect,
    width,
    height,
    inner: [host.clientLeft, host.clientTop, host.clientWidth, host.clientHeight],
    radii,
    tint: rgba(cs.backgroundColor),
    curve: full.values,
    bevel,
    reach: (full.max * (1 + p.dispersion) + p.blur * 3) * zoom + 2,
  }
}

/** 유리 둘레 (끌어올 거리만큼 넓힌 뷰포트 영역). */
const around = (job: Job): Rect => ({ x: Math.floor(job.rect.left - job.reach), y: Math.floor(job.rect.top - job.reach), w: Math.ceil(job.rect.width + 2 * job.reach) + 1, h: Math.ceil(job.rect.height + 2 * job.reach) + 1 })

/** 스크롤 중으로 보는 시간 (ms): 이 안에 찍으면 스크롤할 쪽으로 여유분을 붙인다. */
const SCROLLING = 500

function capture(jobs: Job[], now: number): boolean {
  const r = context()
  if (!r) return false
  const sx = scrollX
  const sy = scrollY
  const clips = jobs.map(around)
  const x0 = Math.min(...clips.map((c) => c.x))
  const y0 = Math.min(...clips.map((c) => c.y))
  const x1 = Math.max(...clips.map((c) => c.x + c.w))
  const y1 = Math.max(...clips.map((c) => c.y + c.h))
  const tight: Rect = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
  const scale = Math.min(MAX_SCALE, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1, Math.sqrt(PAGE_BUDGET / Math.max(1, tight.w * tight.h)))
  // 스크롤 중이면 스크롤할 쪽 화면 하나만큼 더 찍어 둔다: 고정 유리 아래로 내용이 지나가도 자리만 옮긴다
  const doc = shift(tight, sx, sy)
  const wide =
    now - scrolledAt < SCROLLING && !pinned
      ? withMargin({ region: doc, direction, viewport: innerHeight, documentHeight: document.documentElement.scrollHeight, scale, budget: PAGE_BUDGET, maxTexture: r.maxTexture })
      : doc
  const region = shift(wide, -sx, -sy)
  const up = tight.y - region.y
  const down = region.y + region.h - (tight.y + tight.h)
  const stretched = up || down ? clips.map((c) => ({ x: c.x, y: c.y - up, w: c.w, h: c.h + up + down })) : clips
  page ??= document.createElement('canvas')
  const w = Math.max(1, Math.ceil(region.w * scale))
  const h = Math.max(1, Math.ceil(region.h * scale))
  if (page.width !== w) page.width = w
  if (page.height !== h) page.height = h
  const ctx = page.getContext('2d')
  if (!ctx) return false
  const started = performance.now()
  let painted = { pinned: false }
  const run = () => {
    painted = paintPage({ ctx, region, clips: stretched, scale, safe, skip: (el) => el.hasAttribute('data-tobiglass') || el.hasAttribute('data-tobiglass-canvas'), later: recapture })
    r.upload(page!, [region.x, region.y, region.w, region.h], scale)
  }
  try {
    run()
  } catch {
    // 교차 출처 화소가 섞였다 (CORS 없는 video·canvas): 빼고 다시 그린다
    if (safe) return false
    safe = true
    try {
      run()
    } catch {
      return false
    }
  }
  captured = wide
  pinned = painted.pinned
  const cost = performance.now() - started
  nextCapture = nextAllowed(now, cost)
  last.capture = cost
  last.pixels = w * h
  last.captures++
  return true
}

/** 마지막 찍기와 그리기에 든 시간 (ms), 페이지 그림 화소 수, 지금까지 찍은·그린·돈 횟수. 측정과 테스트용. */
const last = { capture: 0, draw: 0, glasses: 0, pixels: 0, captures: 0, draws: 0, ticks: 0 }
export const stats = (): Readonly<typeof last> => ({ ...last })

/** 밝힌 원본(재생 중인 video, canvas)이 있으면 다음 프레임에도 찍는다. */
function live(): boolean {
  for (const el of document.querySelectorAll('[data-glass-source]')) {
    if (el instanceof HTMLVideoElement ? !el.paused && !el.ended : el instanceof HTMLCanvasElement) return true
  }
  return false
}

let generation = 0

function tick(now: number): void {
  frame = 0
  last.ticks++
  if (document.hidden) return
  const r = context()
  if (!r) return
  // 읽기 먼저 (레이아웃을 한 번만 계산한다), 그다음 그리기
  const jobs: Job[] = []
  for (const entry of entries) {
    const job = measure(entry)
    if (job) jobs.push(job)
  }
  if (!jobs.length) {
    dirty = false
    return
  }
  const sx = scrollX
  const sy = scrollY
  if (needsCapture({ dirty, captured, needs: jobs.map((job) => shift(around(job), sx, sy)) })) {
    if (now < nextCapture) {
      // 쉬는 중: 지금 그림으로 그리고, 쉬는 시간이 끝나면 다시 찍는다
      waiting ||= setTimeout(() => {
        waiting = 0
        schedule(true)
      }, nextCapture - now)
    } else {
      dirty = false
      if (capture(jobs, now)) generation++
    }
  }
  if (!captured) return
  // 그림은 문서 좌표: 지금 스크롤 자리로 옮겨 둔다
  r.place([captured.x - sx, captured.y - sy, captured.w, captured.h])
  const dpr = Math.min(MAX_SCALE, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1)
  const drawStart = performance.now()
  let drawn = 0
  for (const job of jobs) {
    const { entry, rect, width, height, inner } = job
    const p = entry.params
    const zoom: [number, number] = [rect.width / width, rect.height / height]
    const scale = Math.min(dpr * Math.max(zoom[0], zoom[1]), Math.sqrt(GLASS_BUDGET / Math.max(1, inner[2] * inner[3])))
    const w = Math.max(1, Math.round(inner[2] * scale))
    const h = Math.max(1, Math.round(inner[3] * scale))
    // 문서 좌표로 견준다: 내용과 함께 스크롤하는 유리는 다시 그릴 일이 없다
    const key = [generation, rect.left + sx, rect.top + sy, rect.width, rect.height, width, height, w, h, job.radii.join(), job.tint.join(), p.bevel, p.depth, p.ior, p.profile, p.blur, p.saturate, p.brightness, p.dispersion, p.specular, p.light].join('|')
    if (key === entry.key) continue
    const picture = r.draw({
      glass: [rect.left, rect.top, width, height],
      zoom,
      origin: [inner[0], inner[1]],
      radii: job.radii,
      width: w,
      height: h,
      scale: w / Math.max(inner[2], 1e-6),
      bevel: job.bevel,
      curve: job.curve,
      dispersion: p.dispersion,
      blur: p.blur,
      saturate: p.saturate,
      brightness: p.brightness,
      tint: job.tint,
      specular: p.specular,
      light: p.light,
    })
    if (!picture) return
    entry.key = key
    entry.show(picture)
    drawn++
    last.draws++
  }
  if (drawn) {
    last.draw = performance.now() - drawStart
    last.glasses = drawn
  }
  if (live()) schedule(true)
}
