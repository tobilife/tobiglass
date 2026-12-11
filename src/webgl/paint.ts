import { linearLine, parseAngle, parseGradient, parseLen, placeStops, radialSize, resolve, splitTop, type Gradient } from './css'

// 유리 뒤를 캔버스 2D로 다시 그린다 (어림 그림). 굴절이 없는 엔진에서 셰이더가 굽힐 그림이다.
// 그리는 것: 배경색, 배경 그림(url, 선형·방사형·원뿔 그라디언트, 크기·위치·반복), 둥근 모서리, 실선 테두리,
// img·video·canvas, 글자(줄마다), 불투명도, overflow 자르기, z-index 순서(대략), 열린 섀도 트리와 슬롯.
// 빠지는 것: 그림자, 가상 요소(::before/::after), 회전·기울임, 마스크·clip-path, 인라인 SVG, iframe,
// 교차 출처 그림(CORS 없이), 혼합 모드, 폼 컨트롤의 기본 모양. 유리 요소와 그 안은 그리지 않는다.

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface PaintJob {
  ctx: CanvasRenderingContext2D
  /** 그릴 영역 (뷰포트 CSS px). 캔버스의 (0, 0)이 이 영역의 왼쪽 위다. */
  region: Rect
  /** 이 사각형들 안만 그린다 (유리 둘레). */
  clips: Rect[]
  /** CSS px 하나의 화소 수. */
  scale: number
  /** 그리지 않을 요소 (유리와 그 안). */
  skip(element: Element): boolean
  /** 아직 오지 않은 그림이 오면 부른다 (다시 찍기). */
  later(): void
  /** 교차 출처 픽셀을 피한다 (video, canvas를 빼고 다시 그릴 때). */
  safe?: boolean
}

const hit = (r: DOMRect | Rect, s: Rect): boolean => {
  const x = 'left' in r ? r.left : r.x
  const y = 'top' in r ? r.top : r.y
  const w = 'width' in r ? r.width : r.w
  const h = 'height' in r ? r.height : r.h
  return x < s.x + s.w && x + w > s.x && y < s.y + s.h && y + h > s.y
}

const images = new Map<string, HTMLImageElement | null>()

/** url의 그림. 아직 오지 않았으면 불러오기를 시작하고 null (오면 `later`). 실패도 null. */
function image(url: string, later: () => void): HTMLImageElement | null {
  const cached = images.get(url)
  if (cached !== undefined) return cached && cached.complete && cached.naturalWidth ? cached : null
  if (images.size > 64) images.delete(images.keys().next().value!)
  const img = new Image()
  // 교차 출처 그림은 CORS로만 받는다: 그냥 그리면 캔버스가 오염돼 텍스처로 올릴 수 없다
  if (!/^(data|blob):/.test(url)) img.crossOrigin = 'anonymous'
  img.decoding = 'async'
  images.set(url, img)
  img.onload = later
  img.onerror = () => images.set(url, null)
  img.src = url
  return null
}

const sameOrigin = (url: string): boolean => {
  try {
    const u = new URL(url, location.href)
    return u.origin === location.origin || u.protocol === 'data:' || u.protocol === 'blob:'
  } catch {
    return false
  }
}

const num = (v: string): number => parseFloat(v) || 0

/** 네 모서리 반지름 (가로값만: 타원 모서리는 원으로 어림한다). */
function radii(cs: CSSStyleDeclaration, w: number, h: number): number[] {
  const one = (v: string) => {
    const first = v.split(' ')[0] ?? '0'
    return first.endsWith('%') ? (num(first) / 100) * Math.min(w, h) : num(first)
  }
  const r = [one(cs.borderTopLeftRadius), one(cs.borderTopRightRadius), one(cs.borderBottomRightRadius), one(cs.borderBottomLeftRadius)]
  const f = Math.min(1, w / Math.max(r[0]! + r[1]!, 1e-6), w / Math.max(r[3]! + r[2]!, 1e-6), h / Math.max(r[0]! + r[3]!, 1e-6), h / Math.max(r[1]! + r[2]!, 1e-6))
  return r.map((v) => v * f)
}

function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number[]): void {
  ctx.beginPath()
  if (r.some((v) => v > 0) && typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r)
  else ctx.rect(x, y, w, h)
}

/** 배경 그림 한 겹의 크기 (CSS `background-size`). */
function layerSize(value: string, area: Rect, natural: [number, number] | null): [number, number] {
  const [iw, ih] = natural ?? [area.w, area.h]
  if (value === 'cover' || value === 'contain') {
    if (!natural) return [area.w, area.h]
    const k = (value === 'cover' ? Math.max : Math.min)(area.w / iw, area.h / ih)
    return [iw * k, ih * k]
  }
  const [a, b] = splitTop(value, ' ')
  const la = a === 'auto' ? null : parseLen(a)
  const lb = !b || b === 'auto' ? null : parseLen(b)
  let w = la ? resolve(la, area.w) : null
  let h = lb ? resolve(lb, area.h) : null
  if (w == null && h == null) return [iw, ih]
  if (w == null) w = natural ? (h! * iw) / ih : area.w
  if (h == null) h = natural ? (w * ih) / iw : area.h
  return [w, h]
}

/**
 * 반복 그라디언트: 한 주기를 그라디언트 선 밖까지 이어 붙이고, 선을 그만큼 늘린다 (캔버스는 반복하지 않는다).
 * 0–1 밖 위치를 받아 늘린 선 기준 0–1로 돌려준다. `[t0, t1]`은 늘린 선의 양 끝 (원래 선 기준).
 */
export function repeatStops(stops: { color: string; offset: number }[], floor: number): { stops: { color: string; offset: number }[]; t0: number; t1: number } {
  const first = stops[0]!.offset
  const period = stops[stops.length - 1]!.offset - first
  if (!(period > 1e-6)) return { stops: [{ color: stops[stops.length - 1]!.color, offset: 0 }], t0: 0, t1: 1 }
  const k0 = Math.floor(-first / period)
  let k1 = Math.ceil((1 - first) / period)
  // 너무 잘면 앞쪽 1024 주기만
  if (k1 - k0 > 1024) k1 = k0 + 1024
  const t0 = Math.max(floor, first + k0 * period)
  const t1 = first + k1 * period
  const out: { color: string; offset: number }[] = []
  for (let k = k0; k < k1; k++) for (const s of stops) out.push({ color: s.color, offset: (Math.max(t0, s.offset + k * period) - t0) / (t1 - t0) })
  return { stops: out, t0, t1 }
}

/** 그라디언트를 (0, 0)–(w, h) 상자에 맞춘 캔버스 채우기로 만든다. 못 만들면 null. */
export function gradientFill(ctx: CanvasRenderingContext2D, g: Gradient, w: number, h: number): CanvasGradient | null {
  let fill: CanvasGradient
  if (g.kind === 'linear') {
    const line = linearLine(g.direction ? (parseAngle(g.direction, w, h) ?? 180) : 180, w, h)
    let stops = placeStops(g.stops, line.length)
    let t0 = 0
    let t1 = 1
    if (g.repeating) ({ stops, t0, t1 } = repeatStops(stops, -Infinity))
    const at = (t: number): [number, number] => [line.x0 + (line.x1 - line.x0) * t, line.y0 + (line.y1 - line.y0) * t]
    fill = ctx.createLinearGradient(...at(t0), ...at(t1))
    return addStops(fill, stops)
  }
  if (g.kind === 'radial') {
    const { cx, cy, rx, ry } = radialSize(g, w, h)
    let stops = placeStops(g.stops, rx)
    let t0 = 0
    let t1 = 1
    if (g.repeating) ({ stops, t0, t1 } = repeatStops(stops, 0))
    // 캔버스 방사형은 원이다: 타원은 그릴 때 세로로 늘린다 (부르는 쪽이 scale(1, ry / rx))
    const y = cy * (rx / Math.max(ry, 1e-6))
    fill = ctx.createRadialGradient(cx, y, t0 * rx, cx, y, Math.max(t1 * rx, 1e-6))
    return addStops(fill, stops)
  }
  if (typeof ctx.createConicGradient !== 'function') return null
  const from = g.direction ? (parseAngle(g.direction) ?? 0) : 0
  fill = ctx.createConicGradient(((from - 90) * Math.PI) / 180, resolve(g.position[0], w), resolve(g.position[1], h))
  let stops = placeStops(
    g.stops.map((s) => ({ color: s.color, at: s.at && { px: 0, pct: s.at.pct + (s.at.px / 360) * 100 } })),
    360,
  )
  // 원뿔은 한 바퀴가 전부다: 반복은 한 바퀴 안에서만 잇고 넘치는 위치는 자른다
  if (g.repeating) {
    const r = repeatStops(stops, 0)
    stops = r.stops.map((s) => ({ color: s.color, offset: r.t0 + s.offset * (r.t1 - r.t0) }))
  }
  return addStops(fill, stops)
}

function addStops(fill: CanvasGradient, stops: { color: string; offset: number }[]): CanvasGradient | null {
  try {
    for (const s of stops) fill.addColorStop(Math.min(1, Math.max(0, s.offset)), s.color === 'transparent' ? 'rgba(0,0,0,0)' : s.color)
  } catch {
    return null
  }
  return fill
}

interface Walk {
  job: PaintJob
  styles: Map<Element, CSSStyleDeclaration>
  range: Range
  /** 고정(fixed, sticky, background-attachment: fixed) 요소를 그렸다: 스크롤하면 그림이 달라진다. */
  pinned: boolean
}

export interface Painted {
  /** 스크롤에 따라 달라지는 것을 그렸는지 (고정 요소). 그렇지 않으면 그림을 문서 좌표로 옮겨 쓸 수 있다. */
  pinned: boolean
}

function style(walk: Walk, el: Element): CSSStyleDeclaration {
  let cs = walk.styles.get(el)
  if (!cs) walk.styles.set(el, (cs = getComputedStyle(el)))
  return cs
}

function paintBackground(walk: Walk, cs: CSSStyleDeclaration, r: DOMRect, round: number[], root: boolean): void {
  const { ctx, later } = walk.job
  const clipText = /text/.test(cs.backgroundClip || cs.getPropertyValue('-webkit-background-clip'))
  if (clipText) return
  if (!root) {
    const color = cs.backgroundColor
    if (color && !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(color)) {
      ctx.fillStyle = color
      box(ctx, r.left, r.top, r.width, r.height, round)
      ctx.fill()
    }
  }
  const value = cs.backgroundImage
  if (!value || value === 'none') return
  const layers = splitTop(value)
  const sizes = splitTop(cs.backgroundSize)
  const positions = splitTop(cs.backgroundPosition)
  const repeats = splitTop(cs.backgroundRepeat)
  const area: Rect = { x: r.left, y: r.top, w: r.width, h: r.height }
  ctx.save()
  box(ctx, r.left, r.top, r.width, r.height, round)
  ctx.clip()
  // 뒤 겹부터: 목록의 첫 겹이 맨 위다
  for (let i = layers.length - 1; i >= 0; i--) {
    const layer = layers[i]!
    const at = (list: string[]) => list[i % Math.max(list.length, 1)] ?? ''
    const url = /^url\(["']?(.*?)["']?\)$/.exec(layer)?.[1]
    const img = url ? image(url, later) : null
    const gradient = url ? null : parseGradient(layer)
    if (!img && !gradient) continue
    const [w, h] = layerSize(at(sizes) || 'auto', area, img ? [img.naturalWidth, img.naturalHeight] : null)
    if (w < 0.5 || h < 0.5) continue
    const [px, py] = splitTop(at(positions) || '0% 0%', ' ')
    const lx = parseLen(px) ?? { px: 0, pct: 0 }
    const ly = parseLen(py) ?? { px: 0, pct: 0 }
    const x = area.x + lx.px + (lx.pct / 100) * (area.w - w)
    const y = area.y + ly.px + (ly.pct / 100) * (area.h - h)
    const rep = at(repeats) || 'repeat'
    const words = rep.split(' ')
    const [ax, ay] = words.length === 2 ? words : rep === 'repeat-x' ? ['repeat', 'no-repeat'] : rep === 'repeat-y' ? ['no-repeat', 'repeat'] : [rep, rep]
    const rx = ax !== 'no-repeat'
    const ry = ay !== 'no-repeat'
    // 반복은 영역 안에서만, 너무 잘게 쪼개지면 그만둔다
    const x0 = rx ? x - Math.ceil((x - area.x) / w) * w : x
    const y0 = ry ? y - Math.ceil((y - area.y) / h) * h : y
    const nx = rx ? Math.min(64, Math.ceil((area.x + area.w - x0) / w)) : 1
    const ny = ry ? Math.min(64, Math.ceil((area.y + area.h - y0) / h)) : 1
    for (let j = 0; j < ny; j++)
      for (let k = 0; k < nx; k++) {
        const tx = x0 + k * w
        const ty = y0 + j * h
        if (!hit({ x: tx, y: ty, w, h }, walk.job.region)) continue
        if (img) {
          if (!walk.job.safe || url == null || sameOrigin(url) || img.crossOrigin) ctx.drawImage(img, tx, ty, w, h)
          continue
        }
        const g = gradient!
        const fill = gradientFill(ctx, g, w, h)
        if (!fill) continue
        ctx.save()
        ctx.translate(tx, ty)
        if (g.kind === 'radial') {
          const { rx: a, ry: b } = radialSize(g, w, h)
          ctx.scale(1, b / Math.max(a, 1e-6))
          ctx.fillStyle = fill
          ctx.fillRect(0, 0, w, (h * a) / Math.max(b, 1e-6))
        } else {
          ctx.fillStyle = fill
          ctx.fillRect(0, 0, w, h)
        }
        ctx.restore()
      }
  }
  ctx.restore()
}

function paintBorder(ctx: CanvasRenderingContext2D, cs: CSSStyleDeclaration, r: DOMRect, round: number[]): void {
  const sides = ['Top', 'Right', 'Bottom', 'Left'] as const
  const widths = sides.map((s) => (/^(none|hidden)$/.test(cs.getPropertyValue(`border-${s.toLowerCase()}-style`)) ? 0 : num(cs.getPropertyValue(`border-${s.toLowerCase()}-width`))))
  if (!widths.some((w) => w > 0)) return
  const colors = sides.map((s) => cs.getPropertyValue(`border-${s.toLowerCase()}-color`))
  if (widths.every((w) => w === widths[0]) && colors.every((c) => c === colors[0])) {
    const w = widths[0]!
    ctx.strokeStyle = colors[0]!
    ctx.lineWidth = w
    box(ctx, r.left + w / 2, r.top + w / 2, r.width - w, r.height - w, round.map((v) => Math.max(0, v - w / 2)))
    ctx.stroke()
    return
  }
  const [t, ri, b, l] = widths as [number, number, number, number]
  const rects: [number, number, number, number][] = [
    [r.left, r.top, r.width, t],
    [r.right - ri, r.top, ri, r.height],
    [r.left, r.bottom - b, r.width, b],
    [r.left, r.top, l, r.height],
  ]
  rects.forEach((rect, i) => {
    if (!widths[i]) return
    ctx.fillStyle = colors[i]!
    ctx.fillRect(...rect)
  })
}

/** img·video·canvas의 내용 (object-fit: fill, contain, cover, none). */
function paintReplaced(walk: Walk, el: Element, cs: CSSStyleDeclaration, r: DOMRect): void {
  const { ctx, later, safe } = walk.job
  let source: CanvasImageSource | null = null
  let iw = 0
  let ih = 0
  if (el instanceof HTMLImageElement) {
    const url = el.currentSrc || el.src
    if (!url) return
    // 페이지의 img가 CORS 없이 받은 교차 출처 그림이면 같은 주소를 CORS로 따로 받는다
    const own = sameOrigin(url) || el.crossOrigin ? el : image(url, later)
    if (!own || !own.complete || !own.naturalWidth) return
    source = own
    iw = own.naturalWidth
    ih = own.naturalHeight
  } else if (el instanceof HTMLVideoElement) {
    if (safe || el.readyState < 2 || (!sameOrigin(el.currentSrc) && !el.crossOrigin)) return
    source = el
    iw = el.videoWidth
    ih = el.videoHeight
  } else if (el instanceof HTMLCanvasElement) {
    if (safe || el.hasAttribute('data-tobiglass-canvas')) return
    source = el
    iw = el.width
    ih = el.height
  }
  if (!source || !iw || !ih) return
  const pad = [num(cs.paddingTop) + num(cs.borderTopWidth), num(cs.paddingRight) + num(cs.borderRightWidth), num(cs.paddingBottom) + num(cs.borderBottomWidth), num(cs.paddingLeft) + num(cs.borderLeftWidth)] as const
  const bx = r.left + pad[3]
  const by = r.top + pad[0]
  const bw = r.width - pad[1] - pad[3]
  const bh = r.height - pad[0] - pad[2]
  const fit = cs.objectFit
  let w = bw
  let h = bh
  if (fit === 'contain' || fit === 'cover' || fit === 'scale-down') {
    const k = fit === 'cover' ? Math.max(bw / iw, bh / ih) : Math.min(bw / iw, bh / ih, fit === 'scale-down' ? 1 : Infinity)
    w = iw * k
    h = ih * k
  } else if (fit === 'none') {
    w = iw
    h = ih
  }
  const [px, py] = splitTop(cs.objectPosition || '50% 50%', ' ')
  const lx = parseLen(px) ?? { px: 0, pct: 50 }
  const ly = parseLen(py) ?? { px: 0, pct: 50 }
  ctx.save()
  ctx.beginPath()
  ctx.rect(bx, by, bw, bh)
  ctx.clip()
  ctx.drawImage(source, bx + lx.px + (lx.pct / 100) * (bw - w), by + ly.px + (ly.pct / 100) * (bh - h), w, h)
  ctx.restore()
}

const TRANSFORM: Record<string, (s: string) => string> = {
  uppercase: (s) => s.toUpperCase(),
  lowercase: (s) => s.toLowerCase(),
  capitalize: (s) => s.replace(/(^|\s)(\S)/g, (_, a: string, b: string) => a + b.toUpperCase()),
}

/** 글자 노드 하나: 줄(사각형)마다 그 줄에 놓인 낱말을 그린다. */
function paintText(walk: Walk, node: Text, cs: CSSStyleDeclaration): void {
  const { ctx, region } = walk.job
  const raw = node.data
  if (!raw.trim()) return
  const range = walk.range
  range.selectNodeContents(node)
  const whole = range.getBoundingClientRect()
  if (!whole.width || !hit(whole, region)) return
  ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
  // 그라디언트 글자(background-clip: text)는 채움색이 투명하다: 글자색으로 어림한다
  const fill = cs.getPropertyValue('-webkit-text-fill-color')
  ctx.fillStyle = fill && !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(fill) ? fill : cs.color
  if ('letterSpacing' in ctx) (ctx as { letterSpacing: string }).letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing
  ctx.textBaseline = 'alphabetic'
  const fix = TRANSFORM[cs.textTransform] ?? ((s: string) => s)
  const pre = /^(pre|pre-wrap|break-spaces)$/.test(cs.whiteSpace)
  const metrics = ctx.measureText('Hg')
  const ascent = metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent
  const descent = metrics.fontBoundingBoxDescent ?? metrics.actualBoundingBoxDescent
  const draw = (text: string, rect: DOMRect) => {
    // 글자 상자 안에서 글꼴 높이를 가운데 둔 기준선
    ctx.fillText(fix(text), rect.left, rect.top + (rect.height - ascent - descent) / 2 + ascent)
  }
  const rects = range.getClientRects()
  if (rects.length === 1) return draw(pre ? raw : raw.replace(/\s+/g, ' ').trim(), rects[0]!)
  // 여러 줄: 낱말마다 자리를 잰다 (영역에 걸친 줄의 낱말만)
  const words = /\S+/g
  let m: RegExpExecArray | null
  while ((m = words.exec(raw))) {
    range.setStart(node, m.index)
    range.setEnd(node, m.index + m[0].length)
    const list = range.getClientRects()
    const rect = list[0]
    if (!rect || !hit(rect, region)) continue
    if (list.length > 1) {
      // 낱말이 줄을 넘어가며 쪼개졌다: 조각마다 글자를 나눠 그린다 (드물다)
      draw(m[0], rect)
      continue
    }
    draw(m[0], rect)
  }
}

const VOID = /^(IMG|VIDEO|CANVAS|INPUT|TEXTAREA|SELECT|IFRAME|OBJECT|EMBED|svg|SVG)$/

/** 쌓임 순서 (대략): 음수 z-index, 보통 흐름, 위치 잡힌 것(z auto/0), 양수 z-index. */
function order(walk: Walk, children: Element[]): Element[] {
  if (children.length < 2) return children
  const keyed = children.map((el, i) => {
    const cs = style(walk, el)
    const positioned = cs.position !== 'static'
    const z = cs.zIndex === 'auto' ? 0 : num(cs.zIndex)
    const band = z < 0 ? 0 : !positioned && z === 0 ? 1 : z === 0 ? 2 : 3
    return { el, i, band, z }
  })
  keyed.sort((a, b) => a.band - b.band || (a.band === 3 || a.band === 0 ? a.z - b.z : 0) || a.i - b.i)
  return keyed.map((k) => k.el)
}

/** 그릴 자식: 열린 섀도 트리가 있으면 그것, 슬롯이면 꽂힌 노드. */
function childrenOf(el: Element): Node[] {
  if (el.shadowRoot) return [...el.shadowRoot.childNodes]
  if (el instanceof HTMLSlotElement) {
    const assigned = el.assignedNodes({ flatten: true })
    return assigned.length ? assigned : [...el.childNodes]
  }
  return [...el.childNodes]
}

function visit(walk: Walk, el: Element, depth: number, fixed: boolean): void {
  const { job } = walk
  if (depth > 64 || job.skip(el) || el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'TEMPLATE') return
  const cs = style(walk, el)
  if (cs.display === 'none' || cs.contentVisibility === 'hidden') return
  const opacity = num(cs.opacity === '' ? '1' : cs.opacity)
  if (opacity <= 0) return
  const { ctx } = job
  const r = el.getBoundingClientRect()
  const pinned = fixed || cs.position === 'fixed' || cs.position === 'sticky'
  if (!walk.pinned && hit(r, job.region) && (pinned || /fixed/.test(cs.backgroundAttachment))) walk.pinned = true
  const clips = cs.overflowX !== 'visible' || cs.overflowY !== 'visible' || /paint|strict|content/.test(cs.contain)
  // 자르는 상자가 영역 밖이면 안쪽도 보이지 않는다
  if (clips && !hit(r, job.region)) return
  ctx.save()
  ctx.globalAlpha *= opacity
  const root = el === document.documentElement || el === document.body
  const visible = cs.visibility === 'visible'
  const display = cs.display !== 'contents'
  const round = display ? radii(cs, r.width, r.height) : [0, 0, 0, 0]
  if (visible && display && r.width > 0 && r.height > 0 && hit(r, job.region)) {
    paintBackground(walk, cs, r, round, root)
    paintBorder(ctx, cs, r, round)
    paintReplaced(walk, el, cs, r)
  }
  if (!VOID.test(el.tagName)) {
    if (clips && display) {
      box(ctx, r.left, r.top, r.width, r.height, round)
      ctx.clip()
    }
    const nodes = childrenOf(el)
    const elements: Element[] = []
    for (const node of nodes) {
      if (node.nodeType === 3) {
        if (visible) paintText(walk, node as Text, cs)
      } else if (node.nodeType === 1) elements.push(node as Element)
    }
    for (const child of order(walk, elements)) visit(walk, child, depth + 1, pinned)
  }
  ctx.restore()
}

/** 페이지 바탕색: html, 없으면 body, 그것도 없으면 색 구성(밝음/어두움)에 따른 캔버스 색. */
function rootColor(): string {
  const transparent = (c: string) => !c || c === 'transparent' || /^rgba\(.*,\s*0\)$/.test(c)
  const html = getComputedStyle(document.documentElement)
  if (!transparent(html.backgroundColor)) return html.backgroundColor
  const body = document.body && getComputedStyle(document.body).backgroundColor
  if (body && !transparent(body)) return body
  // 글자색이 밝으면 어두운 구성이다
  const m = /(\d+)[, ]+(\d+)[, ]+(\d+)/.exec(html.color)
  const light = m ? (+m[1]! + +m[2]! + +m[3]!) / 3 > 128 : false
  return light ? '#1c1b22' : '#ffffff'
}

/** 영역을 그린다. */
export function paintPage(job: PaintJob): Painted {
  const { ctx, region, scale } = job
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalAlpha = 1
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.setTransform(scale, 0, 0, scale, -region.x * scale, -region.y * scale)
  ctx.save()
  ctx.beginPath()
  for (const c of job.clips) ctx.rect(c.x, c.y, c.w, c.h)
  ctx.clip()
  ctx.fillStyle = rootColor()
  ctx.fillRect(region.x, region.y, region.w, region.h)
  const walk: Walk = { job, styles: new Map(), range: document.createRange(), pinned: false }
  visit(walk, document.documentElement, 0, false)
  ctx.restore()
  return { pinned: walk.pinned }
}
