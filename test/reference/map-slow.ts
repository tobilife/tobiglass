// 기준 구현: 모든 칸을 하나씩 계산하던 예전 map.ts. 빠른 구현이 픽셀 하나까지 같은지 견주는 데만 쓴다.
import { clamp, fitRadii, sampleEdge, smoothstep, type EdgeSample, type Shape } from '../../src/core/math'
import { displacementCurve, sampleCurve, type Optics } from '../../src/core/optics'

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
  const edge: EdgeSample = { inside: 0, nx: 0, ny: 0 }
  for (let y = 0; y < h; y++) {
    const py = ((y + 0.5) / h) * shape.height - hy
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      let r = 128
      let g = 128
      if (active) {
        const px = ((x + 0.5) / w) * shape.width - hx
        sampleEdge(px, py, hx, hy, radii, edge)
        if (edge.inside > 0 && edge.inside < bevel) {
          const k = sampleCurve(curve, edge.inside / bevel) / curve.max
          r = 128 + 127 * k * edge.nx
          g = 128 + 127 * k * edge.ny
        }
      }
      data[i] = Math.round(r)
      data[i + 1] = Math.round(g)
      data[i + 2] = 128
      data[i + 3] = 255
    }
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
  const edge: EdgeSample = { inside: 0, nx: 0, ny: 0 }
  for (let y = 0; y < h; y++) {
    const py = ((y + 0.5) / h) * shape.height - hy
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const px = ((x + 0.5) / w) * shape.width - hx
      sampleEdge(px, py, hx, hy, radii, edge)
      let alpha = 0
      if (edge.inside > -aa) {
        // 바깥을 향한 법선과 빛 방향의 내적
        const facing = -(edge.nx * lx + edge.ny * ly)
        const lit = facing > 0 ? facing * facing : 0.45 * facing * facing
        const rim = smoothstep(-aa, aa, edge.inside) * (1 - smoothstep(line - aa, line + aa, edge.inside))
        // 선 안쪽으로 번지는 부드러운 광택
        const sheen = 0.22 * (1 - smoothstep(line, line * 5, edge.inside)) * smoothstep(-aa, aa, edge.inside)
        alpha = specular.intensity * (0.12 + 0.88 * lit) * Math.max(rim, sheen)
      }
      data[i] = 255
      data[i + 1] = 255
      data[i + 2] = 255
      data[i + 3] = Math.round(clamp(alpha, 0, 1) * 255)
    }
  }
  return { data, width: w, height: h }
}
