import { clamp, fitRadii, sampleEdge, smoothstep, type EdgeSample, type Shape } from './math'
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
 * 가장자리에서 `band`(CSS px) 안에 있는 칸만 돈다. 그 밖(안쪽)은 호출하지 않는다.
 * `band`는 모서리 반지름보다 작지 않아야 한다: 그래야 안쪽에 모서리 원호가 걸리지 않는다.
 */
function eachRimCell(w: number, h: number, width: number, height: number, band: number, visit: (x: number, y: number, px: number, py: number) => void): void {
  const hx = width / 2
  const hy = height / 2
  // 띠가 차지하는 칸 수 (한 칸 여유)
  const bx = Math.min(w, Math.ceil((band / width) * w) + 1)
  const by = Math.min(h, Math.ceil((band / height) * h) + 1)
  for (let y = 0; y < h; y++) {
    const py = ((y + 0.5) / h) * height - hy
    const whole = y < by || y >= h - by || bx * 2 >= w
    for (let x = 0; x < w; x++) {
      if (!whole && x === bx) x = w - bx
      visit(x, y, ((x + 0.5) / w) * width - hx, py)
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
    const band = Math.max(bevel, radii[0], radii[1], radii[2], radii[3])
    eachRimCell(w, h, shape.width, shape.height, band, (x, y, px, py) => {
      sampleEdge(px, py, hx, hy, radii, edge)
      if (edge.inside > 0 && edge.inside < bevel) {
        const k = sampleCurve(curve, edge.inside / bevel) / curve.max
        const i = (y * w + x) * 4
        data[i] = Math.round(128 + 127 * k * edge.nx)
        data[i + 1] = Math.round(128 + 127 * k * edge.ny)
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
  const band = Math.max(line * 5 + aa, radii[0], radii[1], radii[2], radii[3])
  eachRimCell(w, h, shape.width, shape.height, band, (x, y, px, py) => {
    sampleEdge(px, py, hx, hy, radii, edge)
    if (edge.inside <= -aa) return
    // 바깥을 향한 법선과 빛 방향의 내적
    const facing = -(edge.nx * lx + edge.ny * ly)
    const lit = facing > 0 ? facing * facing : 0.45 * facing * facing
    const rim = smoothstep(-aa, aa, edge.inside) * (1 - smoothstep(line - aa, line + aa, edge.inside))
    // 선 안쪽으로 번지는 부드러운 광택
    const sheen = 0.22 * (1 - smoothstep(line, line * 5, edge.inside)) * smoothstep(-aa, aa, edge.inside)
    const alpha = specular.intensity * (0.12 + 0.88 * lit) * Math.max(rim, sheen)
    data[(y * w + x) * 4 + 3] = Math.round(clamp(alpha, 0, 1) * 255)
  })
  return { data, width: w, height: h }
}
