// 계산된 CSS 값(getComputedStyle)을 캔버스 2D가 그릴 수 있는 꼴로 푼다. DOM 없이 돈다 (test/webgl.test.ts).
// 계산된 값은 엔진이 정규화해 준다: 색은 rgb()/color()/oklch() 같은 함수, 길이는 px, 위치는 % 또는 px.

/** 괄호 밖의 `sep`에서만 자른다: `rgb(1, 2, 3)` 안의 쉼표는 자르지 않는다. */
export function splitTop(value: string, sep: ',' | ' ' = ','): string[] {
  const out: string[] = []
  let depth = 0
  let start = 0
  let quote = ''
  for (let i = 0; i < value.length; i++) {
    const c = value[i]!
    if (quote) {
      if (c === quote) quote = ''
    } else if (c === '"' || c === "'") quote = c
    else if (c === '(') depth++
    else if (c === ')') depth--
    else if (depth === 0 && (sep === ' ' ? /\s/.test(c) : c === sep)) {
      out.push(value.slice(start, i))
      start = i + 1
    }
  }
  out.push(value.slice(start))
  return out.map((s) => s.trim()).filter(Boolean)
}

/** 길이 하나: px와 %를 함께 담는다 (`calc(50% + 4px)`도 이 꼴이다). 모르는 단위는 null. */
export interface Len {
  px: number
  pct: number
}

export function parseLen(token: string | undefined): Len | null {
  if (!token) return null
  const t = token.trim()
  if (t === '0') return { px: 0, pct: 0 }
  let m = /^(-?[\d.]+(?:e-?\d+)?)(px|%)$/i.exec(t)
  if (m) return m[2] === '%' ? { px: 0, pct: +m[1]! } : { px: +m[1]!, pct: 0 }
  // 엔진이 남겨 두는 calc(): 더하기·빼기로 이어진 px와 %만 푼다
  m = /^calc\((.*)\)$/i.exec(t)
  if (!m) return null
  const out = { px: 0, pct: 0 }
  for (const part of m[1]!.replace(/\s*([+-])\s+/g, ' $1').split(/\s+(?=[+-])/)) {
    const v = /^([+-]?)\s*([\d.]+)(px|%)$/.exec(part.trim())
    if (!v) return null
    const n = (v[1] === '-' ? -1 : 1) * +v[2]!
    if (v[3] === '%') out.pct += n
    else out.px += n
  }
  return out
}

export const resolve = (len: Len, size: number): number => len.px + (len.pct / 100) * size

/** 각도 (도). `to right` 같은 방향 키워드도 받는다 (상자 비율에 따라 대각선은 달라진다). */
export function parseAngle(token: string, width = 1, height = 1): number | null {
  const m = /^(-?[\d.]+)(deg|rad|turn|grad)$/.exec(token)
  if (m) {
    const n = +m[1]!
    return m[2] === 'rad' ? (n * 180) / Math.PI : m[2] === 'turn' ? n * 360 : m[2] === 'grad' ? n * 0.9 : n
  }
  const to = /^to\s+(.+)$/.exec(token)
  if (!to) return null
  const words = to[1]!.split(/\s+/)
  const x = words.includes('left') ? -1 : words.includes('right') ? 1 : 0
  const y = words.includes('top') ? -1 : words.includes('bottom') ? 1 : 0
  if (!x && !y) return null
  if (!y) return x > 0 ? 90 : 270
  if (!x) return y > 0 ? 180 : 0
  // 대각선: 그라디언트 선이 반대쪽 두 모서리를 잇는 선과 수직이 되는 각 (CSS Images 3)
  const a = (Math.atan2(width, height) * 180) / Math.PI
  return y < 0 ? (x > 0 ? a : 360 - a) : x > 0 ? 180 - a : 180 + a
}

export interface Stop {
  color: string
  /** 위치 (없으면 null: 앞뒤 사이를 고르게 나눈다). */
  at: Len | null
}

export interface Gradient {
  kind: 'linear' | 'radial' | 'conic'
  repeating: boolean
  /** linear: 방향 토큰 (각도 또는 `to …`). conic: `from` 각도. 없으면 ''. */
  direction: string
  /** radial: 모양·크기 (`circle`, `ellipse farthest-corner`, `40px 20px`…). */
  shape: string
  /** radial·conic: `at` 뒤의 위치 (없으면 가운데). */
  position: [Len, Len]
  stops: Stop[]
}

const CENTER: [Len, Len] = [
  { px: 0, pct: 50 },
  { px: 0, pct: 50 },
]

const KEYWORD_POS: Record<string, number> = { left: 0, top: 0, center: 50, right: 100, bottom: 100 }

/** `at 20% 30%` 같은 위치. 키워드도 받는다. */
export function parsePosition(text: string): [Len, Len] {
  const parts = splitTop(text, ' ')
  if (!parts.length) return CENTER
  const one = (t: string | undefined): Len | null => (t === undefined ? null : t in KEYWORD_POS ? { px: 0, pct: KEYWORD_POS[t]! } : parseLen(t))
  // 키워드는 순서가 바뀔 수 있다 (`top left`)
  if (parts.length === 2 && (parts[0] === 'top' || parts[0] === 'bottom' || parts[1] === 'left' || parts[1] === 'right')) parts.reverse()
  return [one(parts[0]) ?? CENTER[0], one(parts[1]) ?? CENTER[1]]
}

/** `linear-gradient(...)` 하나를 푼다. 모르는 꼴이면 null. */
export function parseGradient(value: string): Gradient | null {
  const m = /^(repeating-)?(linear|radial|conic)-gradient\((.*)\)$/is.exec(value.trim())
  if (!m) return null
  const kind = m[2]!.toLowerCase() as Gradient['kind']
  const args = splitTop(m[3]!)
  let direction = ''
  let shape = ''
  let position = CENTER
  // 첫 인자가 색 정지점이 아니면 머리말(방향·모양·위치)이다. 색 보간 공간(`in oklab`)은 버린다
  const head = args[0] ?? ''
  if (isHead(kind, head)) {
    args.shift()
    const text = head.replace(/\bin\s+[\w-]+(\s+(shorter|longer|increasing|decreasing)\s+hue)?/i, '').trim()
    const at = text.split(/\bat\b/)
    const before = (at[0] ?? '').trim()
    if (at.length > 1) position = parsePosition(at[1]!.trim())
    if (kind === 'linear') direction = before
    else if (kind === 'conic') direction = before.replace(/^from\s+/, '')
    else shape = before
  }
  const stops: Stop[] = []
  for (const arg of args) {
    const parts = splitTop(arg, ' ')
    const lens = parts.map(parseLen)
    // 위치만 있는 인자는 색 힌트(중간점)다: 버린다
    if (lens.every((l) => l)) continue
    // 위치는 끝에서부터, 나머지가 색이다 (색 함수 안의 공백은 splitTop이 지켜 준다)
    let end = parts.length
    while (end > 1 && lens[end - 1] && end > parts.length - 2) end--
    const color = parts.slice(0, end).join(' ')
    const positions = lens.slice(end) as Len[]
    if (!positions.length) stops.push({ color, at: null })
    // 위치가 둘이면 같은 색 정지점 두 개다
    for (const at of positions) stops.push({ color, at })
  }
  if (stops.length < 1) return null
  return { kind, repeating: !!m[1], direction, shape, position, stops }
}

function isHead(kind: Gradient['kind'], arg: string): boolean {
  if (/^(to\s|from\s|at\s|in\s)/.test(arg) || /\bat\s/.test(arg)) return true
  if (kind === 'linear') return /^-?[\d.]+(deg|rad|turn|grad)$/.test(arg)
  if (kind === 'radial') return /^(circle|ellipse|closest-|farthest-)/.test(arg) || /^[\d.]+(px|%)(\s+[\d.]+(px|%))?$/.test(arg)
  return false
}

/**
 * 정지점을 0–1 위치로 정리한다 (CSS Images 3 규칙): 처음·끝이 비면 0과 1, 앞보다 작은 위치는 앞으로 올리고,
 * 빈 위치는 앞뒤 사이를 고르게 나눈다. `length`는 그라디언트 선의 길이 (px를 비율로 바꿀 때 쓴다).
 */
export function placeStops(stops: Stop[], length: number): { color: string; offset: number }[] {
  const n = stops.length
  const at: (number | null)[] = stops.map((s) => (s.at ? resolve(s.at, length) / Math.max(length, 1e-6) : null))
  if (at[0] == null) at[0] = 0
  if (at[n - 1] == null) at[n - 1] = Math.max(1, ...(at.filter((v) => v != null) as number[]))
  let max = -Infinity
  for (let i = 0; i < n; i++) {
    if (at[i] == null) continue
    max = Math.max(max, at[i]!)
    at[i] = max
  }
  for (let i = 1; i < n; i++) {
    if (at[i] != null) continue
    let j = i
    while (at[j] == null) j++
    const a = at[i - 1]!
    const b = at[j]!
    for (let k = i; k < j; k++) at[k] = a + ((b - a) * (k - i + 1)) / (j - i + 1)
    i = j
  }
  return stops.map((s, i) => ({ color: s.color, offset: at[i]! }))
}

/** 선형 그라디언트의 시작·끝점 (상자 기준 px)과 선의 길이. */
export function linearLine(angle: number, width: number, height: number): { x0: number; y0: number; x1: number; y1: number; length: number } {
  const rad = (angle * Math.PI) / 180
  const sx = Math.sin(rad)
  const cy = -Math.cos(rad)
  const length = Math.abs(width * sx) + Math.abs(height * cy)
  const cx = width / 2
  const ccy = height / 2
  return { x0: cx - (sx * length) / 2, y0: ccy - (cy * length) / 2, x1: cx + (sx * length) / 2, y1: ccy + (cy * length) / 2, length }
}

/** 방사형 그라디언트의 중심과 두 반지름 (상자 기준 px). */
export function radialSize(g: Gradient, width: number, height: number): { cx: number; cy: number; rx: number; ry: number } {
  const cx = resolve(g.position[0], width)
  const cy = resolve(g.position[1], height)
  const words = splitTop(g.shape, ' ')
  const circle = words.includes('circle') || (words.length === 1 && /px$/.test(words[0]!))
  const lens = words.map(parseLen).filter((l): l is Len => !!l)
  if (lens.length) {
    const rx = resolve(lens[0]!, width)
    return { cx, cy, rx, ry: lens[1] ? resolve(lens[1], height) : rx }
  }
  const dx = [cx, width - cx].map(Math.abs)
  const dy = [cy, height - cy].map(Math.abs)
  const size = words.find((w) => /^(closest|farthest)-(side|corner)$/.test(w)) ?? 'farthest-corner'
  const pick = size.startsWith('closest') ? Math.min : Math.max
  const sx = pick(...dx)
  const sy = pick(...dy)
  if (size.endsWith('side')) return circle ? { cx, cy, rx: pick(sx, sy), ry: pick(sx, sy) } : { cx, cy, rx: sx, ry: sy }
  // 모서리: 원은 그 모서리까지의 거리, 타원은 변의 비율을 지키며 모서리를 지난다 (√2 배)
  if (circle) {
    const r = Math.hypot(sx, sy)
    return { cx, cy, rx: r, ry: r }
  }
  return { cx, cy, rx: sx * Math.SQRT2, ry: sy * Math.SQRT2 }
}
