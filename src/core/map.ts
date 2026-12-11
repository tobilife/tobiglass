import { clamp, fitRadii, sampleEdge, smoothstep, type EdgeSample, type Radii, type Shape } from './math'
import { displacementCurve, sampleCurve, type Optics } from './optics'

export interface RasterMap {
  /** RGBA, 비-프리멀티플라이드 (ImageData와 같은 배치). */
  data: Uint8ClampedArray
  width: number
  height: number
}

export interface DisplacementMap extends RasterMap {
  /** `feDisplacementMap`의 `scale` (CSS px). 0이면 굴절이 없다. */
  scale: number
  /** 최대 변위 (CSS px). */
  max: number
}

/** 맵 한 변의 픽셀 수: CSS px × resolution, 최소 1. */
const cells = (size: number, resolution: number) => Math.max(1, Math.round(size * resolution))

// 바이트 순서와 무관하게 같은 값이 되도록 고른 채움 값 (네 바이트가 대칭이 아니므로 순서를 확인한다)
const LITTLE = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1
const NEUTRAL = LITTLE ? 0xff808080 : 0x808080ff
const CLEAR_WHITE = LITTLE ? 0x00ffffff : 0xffffff00

/**
 * 칸 중심의 좌표 (CSS px, 도형 가운데가 0). 정수 연산 뒤 한 번만 나누므로 거울 칸은 부호만 정확히 반대다
 * (2x + 1 − n이 정수로 부호만 바뀌고, 곱셈·나눗셈 반올림은 부호에 대칭이다).
 */
const center = (i: number, n: number, size: number) => ((2 * i + 1 - n) * size) / (2 * n)

/** 네 모서리 반지름이 같으면 도형은 가로·세로로 대칭이다: 왼쪽 위 사분면만 계산하고 거울로 옮긴다. */
const symmetric = (radii: Radii) => radii[0] === radii[1] && radii[0] === radii[2] && radii[0] === radii[3]

/**
 * 가장자리에서 `inset`(CSS px)보다 얕은 칸만 돈다. 그보다 깊은 칸(도형을 `inset`만큼 안으로 줄인 둥근 사각형 안)은
 * 호출하지 않는다: 두 맵 모두 그곳은 채운 값 그대로다. 경계에서 반올림이 갈리지 않도록 한 칸씩 여유를 둔다.
 * `quadrant`면 왼쪽 위 사분면(가운데 줄 포함)만 돈다.
 */
function eachRimCell(w: number, h: number, width: number, height: number, radii: Radii, inset: number, quadrant: boolean, visit: (x: number, y: number, px: number, py: number) => void): void {
  const hx = width / 2
  const hy = height / 2
  // 줄인 도형의 반폭과 모서리 반지름 (반지름이 inset보다 작으면 모서리가 뾰족해진다)
  const ax = hx - inset
  const ay = hy - inset
  const r = radii.map((v) => Math.max(v - inset, 0))
  const cw = width / w
  const xEnd = quadrant ? (w + 1) >> 1 : w
  const yEnd = quadrant ? (h + 1) >> 1 : h
  for (let y = 0; y < yEnd; y++) {
    const py = center(y, h, height)
    // 이 줄에서 줄인 도형이 차지하는 [왼쪽, 오른쪽] (CSS px, 가운데가 0). 없으면 건너뛸 칸도 없다
    let lo = 0
    let hi = -1
    if (ax > 0 && Math.abs(py) < ay) {
      const half = (rr: number) => {
        const q = Math.abs(py) - (ay - rr)
        return q > 0 ? ax - rr + Math.sqrt(rr * rr - q * q) : ax
      }
      // 칸 중심이 안쪽에 있는 칸만, 양쪽에서 한 칸씩 덜 건너뛴다
      lo = Math.ceil((hx - half(py < 0 ? r[0]! : r[3]!)) / cw - 0.5) + 1
      hi = Math.floor((hx + half(py < 0 ? r[1]! : r[2]!)) / cw - 0.5) - 1
    }
    for (let x = 0; x < xEnd; x++) {
      if (x === lo && hi >= lo) x = hi + 1
      if (x < xEnd) visit(x, y, center(x, w, width), py)
    }
  }
}

/**
 * 변위 맵을 만든다. R = x 변위, G = y 변위, 128이 0.
 * `feDisplacementMap`은 P'(x, y) = P(x + scale·(R − 0.5), y + scale·(G − 0.5))로 읽으므로
 * 값 128 ± 127이 ∓max px가 되도록 scale = max · 255 / 127.
 */
export function buildDisplacementMap(shape: Shape, optics: Optics, resolution = 1): DisplacementMap {
  const w = cells(shape.width, resolution)
  const h = cells(shape.height, resolution)
  const data = new Uint8ClampedArray(w * h * 4)
  const hx = shape.width / 2
  const hy = shape.height / 2
  const radii = fitRadii(shape.width, shape.height, shape.radii)
  const bevel = clamp(optics.bevel, 0, Math.min(hx, hy))
  const curve = displacementCurve({ ...optics, bevel })
  const active = bevel > 0 && curve.max > 1e-4
  // 안쪽은 전부 중립(128,128,128,255)이다: 한 번에 채우고 가장자리 띠만 계산한다
  new Uint32Array(data.buffer).fill(NEUTRAL)
  if (active) {
    const edge: EdgeSample = { inside: 0, nx: 0, ny: 0 }
    const quadrant = symmetric(radii)
    eachRimCell(w, h, shape.width, shape.height, radii, bevel, quadrant, (x, y, px, py) => {
      sampleEdge(px, py, hx, hy, radii, edge)
      if (edge.inside > 0 && edge.inside < bevel) {
        const k = 127 * (sampleCurve(curve, edge.inside / bevel) / curve.max)
        const dx = k * edge.nx
        const dy = k * edge.ny
        const i = (y * w + x) * 4
        data[i] = Math.round(128 + dx)
        data[i + 1] = Math.round(128 + dy)
        if (!quadrant) return
        // 거울 칸: 거리는 같고 법선의 부호만 반대다 (가운데 줄은 자기 자신이라 건너뛴다)
        const mx = w - 1 - x
        const my = h - 1 - y
        if (mx !== x) {
          const j = (y * w + mx) * 4
          data[j] = Math.round(128 - dx)
          data[j + 1] = Math.round(128 + dy)
        }
        if (my !== y) {
          const j = (my * w + x) * 4
          data[j] = Math.round(128 + dx)
          data[j + 1] = Math.round(128 - dy)
          if (mx !== x) {
            const m = (my * w + mx) * 4
            data[m] = Math.round(128 - dx)
            data[m + 1] = Math.round(128 - dy)
          }
        }
      }
    })
  }
  return { data, width: w, height: h, max: active ? curve.max : 0, scale: active ? (curve.max * 255) / 127 : 0 }
}

export interface Specular {
  /** 빛이 오는 방향 (도). 0 = 위, 90 = 오른쪽, 시계 방향. 기본 315 (왼쪽 위). */
  angle: number
  /** 테두리 빛의 세기 (0–1). */
  intensity: number
  /** 빛나는 선의 굵기 (CSS px). */
  width: number
}

export const DEFAULT_SPECULAR: Specular = { angle: 315, intensity: 0.6, width: 1.5 }

/**
 * 테두리 하이라이트 맵: 흰색 + 알파. 빛을 마주 보는 가장자리가 가장 밝고, 반대편에 약한 반사가 돈다.
 */
export function buildSpecularMap(shape: Shape, specular: Specular, resolution = 1): RasterMap {
  const w = cells(shape.width, resolution)
  const h = cells(shape.height, resolution)
  const data = new Uint8ClampedArray(w * h * 4)
  const hx = shape.width / 2
  const hy = shape.height / 2
  const radii = fitRadii(shape.width, shape.height, shape.radii)
  const rad = (specular.angle * Math.PI) / 180
  // 빛이 오는 쪽을 가리키는 단위 벡터 (화면 좌표: y는 아래로 증가)
  const lx = Math.sin(rad)
  const ly = -Math.cos(rad)
  const line = Math.max(specular.width, 0.25)
  const aa = 0.75 / resolution
  // 안쪽은 투명한 흰색이다: 한 번에 채우고 빛이 닿는 가장자리 띠만 계산한다
  new Uint32Array(data.buffer).fill(CLEAR_WHITE)
  const edge: EdgeSample = { inside: 0, nx: 0, ny: 0 }
  const quadrant = symmetric(radii)
  // 법선 (nx, ny)에서 빛을 받은 알파. 모양(거리)이 같은 거울 칸은 법선 부호만 바꿔 다시 부른다
  let band = 0
  const at = (i: number, nx: number, ny: number) => {
    // 바깥을 향한 법선과 빛 방향의 내적
    const facing = -(nx * lx + ny * ly)
    const lit = facing > 0 ? facing * facing : 0.45 * facing * facing
    data[i * 4 + 3] = Math.round(clamp(specular.intensity * (0.12 + 0.88 * lit) * band, 0, 1) * 255)
  }
  eachRimCell(w, h, shape.width, shape.height, radii, line * 5, quadrant, (x, y, px, py) => {
    sampleEdge(px, py, hx, hy, radii, edge)
    // 선 폭의 다섯 배보다 안쪽은 광택도 0: 채운 값(투명) 그대로
    if (edge.inside <= -aa || edge.inside >= line * 5) return
    const enter = smoothstep(-aa, aa, edge.inside)
    const rim = enter * (1 - smoothstep(line - aa, line + aa, edge.inside))
    // 선 안쪽으로 번지는 부드러운 광택
    const sheen = 0.22 * (1 - smoothstep(line, line * 5, edge.inside)) * enter
    band = Math.max(rim, sheen)
    const { nx, ny } = edge
    at(y * w + x, nx, ny)
    if (!quadrant) return
    const mx = w - 1 - x
    const my = h - 1 - y
    if (mx !== x) at(y * w + mx, -nx, ny)
    if (my !== y) {
      at(my * w + x, nx, -ny)
      if (mx !== x) at(my * w + mx, -nx, -ny)
    }
  })
  return { data, width: w, height: h }
}

/**
 * 조각 하나가 놓이는 자리 (가로, 세로 따로): 'start'는 앞 모서리에 `size`만큼, 'end'는 뒤 모서리에 `size`만큼,
 * 'mid'는 두 모서리 사이를 늘여 채운다 (양쪽 모서리 밑으로 1 CSS px씩 들어간다), 'all'은 그 축을 자르지 않고 전체.
 */
export type Place = 'start' | 'end' | 'mid' | 'all'

export interface Piece {
  map: RasterMap
  x: Place
  y: Place
}

/**
 * 조각 맵: 모서리와 늘여 쓰는 띠. 가운데는 비어 있다 (변위 맵은 중립, 빛 맵은 투명).
 * 두 축을 다 자르면 여덟 조각(띠 넷, 모서리 넷), 한 축만 자르면 세 조각(띠와 양 끝)이다. 띠가 먼저 온다.
 */
export interface Tiles {
  /** 모서리 조각이 그 축에서 차지하는 길이 (CSS px). */
  size: number
  /** CSS px 하나에 든 화소 수 (정수). */
  resolution: number
  pieces: Piece[]
}

/** 길이 `n`인 축에서 조각이 놓이는 [시작, 길이] (CSS px). `size`는 모서리 조각의 길이. */
export const span = (place: Place, n: number, size: number): [number, number] =>
  place === 'start' ? [0, size] : place === 'end' ? [n - size, size] : place === 'mid' ? [size - 1, n - 2 * size + 2] : [0, n]

/**
 * 가장자리에서 `band` CSS px 안쪽만 무늬가 있는 맵을 조각으로 만든다.
 * 둥근 사각형에서 가장자리까지의 거리와 방향은 모서리 근처에서는 모서리 반지름에만,
 * 곧은 변에서는 변까지의 거리에만 달렸다. 그래서 한 변이 2·band + 1인 작은 도형의 맵을 잘라
 * 띠를 늘이면 어떤 크기에서도 큰 맵과 같은 화소가 된다 (두 변에서 꼭 같은 거리인 대각선 위의 화소는
 * 부동소수점 반올림에 따라 어느 변을 따를지가 갈릴 수 있다: 어느 쪽이든 맞는 값이다).
 * 그 축이 짧거나 길이가 정수가 아니면 자르지 않는다. 두 축 다 자르지 않으면 null: 그런 맵은 어차피 작다.
 * 조각은 작은 도형만으로 정해지므로, 잘린 축으로 크기가 바뀌어도 다시 만들 필요가 없다.
 */
function compactOf(shape: Shape, band: number): (Shape & { b: number; sx: boolean; sy: boolean }) | null {
  const b = Math.ceil(band)
  const n = 2 * b + 1
  const sx = shape.width >= n && Number.isInteger(shape.width)
  const sy = shape.height >= n && Number.isInteger(shape.height)
  // 이미 맞춘 반지름을 넘긴다: 작은 도형에서도 두 반지름의 합은 2b보다 크지 않으므로 다시 줄지 않는다
  return sx || sy ? { width: sx ? n : shape.width, height: sy ? n : shape.height, radii: fitRadii(shape.width, shape.height, shape.radii), b, sx, sy } : null
}

function tiled(compact: ReturnType<typeof compactOf>, res: number, map: (compact: Shape) => RasterMap): Tiles | null {
  if (!compact) return null
  const { b, sx, sy } = compact
  const full = map(compact)
  const c = (b + 1) * res
  // 그 축에서 조각을 잘라 낼 [시작 칸, 칸 수]: 띠는 가운데 한 칸
  const at = (place: Place, n: number): [number, number] => (place === 'end' ? [n - c, c] : place === 'mid' ? [b * res, 1] : place === 'all' ? [0, n] : [0, c])
  const xs: Place[] = sx ? ['start', 'end', 'mid'] : ['all']
  const ys: Place[] = sy ? ['start', 'end', 'mid'] : ['all']
  const all = xs.flatMap((x) => ys.map((y) => [x, y] as const)).filter(([x, y]) => x !== 'mid' || y !== 'mid')
  // 띠가 먼저, 모서리가 나중 (모서리가 위에 놓인다)
  const places = all.filter((p) => p.includes('mid')).concat(all.filter((p) => !p.includes('mid')))
  const src = new Uint32Array(full.data.buffer, full.data.byteOffset, full.width * full.height)
  const pieces = places.map(([x, y]) => {
    const [x0, w] = at(x, full.width)
    const [y0, h] = at(y, full.height)
    const data = new Uint8ClampedArray(w * h * 4)
    const out = new Uint32Array(data.buffer)
    for (let row = 0; row < h; row++) out.set(src.subarray((y0 + row) * full.width + x0, (y0 + row) * full.width + x0 + w), row * w)
    return { map: { data, width: w, height: h }, x, y }
  })
  return { size: b + 1, resolution: res, pieces }
}

const displacementShape = (shape: Shape, optics: Optics) => {
  const bevel = clamp(optics.bevel, 0, Math.min(shape.width, shape.height) / 2)
  return { compact: compactOf(shape, Math.max(bevel, ...fitRadii(shape.width, shape.height, shape.radii))), bevel }
}
// 빛 맵은 가장자리에서 선 폭의 다섯 배 안쪽까지 그린다 (buildSpecularMap)
const specularShape = (shape: Shape, specular: Specular, res: number) =>
  Number.isInteger(res) ? compactOf(shape, Math.max(Math.max(specular.width, 0.25) * 5 + 0.75 / res, ...fitRadii(shape.width, shape.height, shape.radii))) : null

/** 변위 맵 조각이 달린 작은 도형 (캐시 키용). 조각을 쓸 수 없으면 null. */
export const displacementCompact = (shape: Shape, optics: Optics): Shape | null => displacementShape(shape, optics).compact

/** 빛 맵 조각이 달린 작은 도형 (캐시 키용). 조각을 쓸 수 없으면 null. */
export const specularCompact = (shape: Shape, specular: Specular, resolution: number): Shape | null => specularShape(shape, specular, resolution)

/** 변위 맵 조각 (해상도 1). `buildDisplacementMap`과 같은 화소를 크기와 상관없이 만든다. */
export function buildDisplacementTiles(shape: Shape, optics: Optics): Tiles | null {
  const { compact, bevel } = displacementShape(shape, optics)
  return tiled(compact, 1, (small) => buildDisplacementMap(small, { ...optics, bevel }, 1))
}

/** 테두리 빛 맵 조각. `resolution`은 정수 (기기 화소 비율). */
export const buildSpecularTiles = (shape: Shape, specular: Specular, resolution: number): Tiles | null =>
  tiled(specularShape(shape, specular, resolution), resolution, (small) => buildSpecularMap(small, specular, resolution))
