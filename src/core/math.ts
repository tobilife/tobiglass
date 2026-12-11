export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v)

export const smoothstep = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

/** 모서리 반경: 좌상, 우상, 우하, 좌하 (CSS px). */
export type Radii = readonly [number, number, number, number]

export interface Shape {
  width: number
  height: number
  radii: Radii
}

export const uniformRadii = (r: number): Radii => [r, r, r, r]

/**
 * CSS 규칙대로 반경을 박스에 맞춘다: 인접한 두 반경의 합이 변 길이를 넘으면 전체를 같은 비율로 줄인다.
 */
export function fitRadii(width: number, height: number, radii: Radii): Radii {
  const [tl, tr, br, bl] = radii.map((r) => Math.max(0, Number.isFinite(r) ? r : 0)) as unknown as [number, number, number, number]
  const f = Math.min(
    1,
    width / Math.max(tl + tr, 1e-6),
    width / Math.max(bl + br, 1e-6),
    height / Math.max(tl + bl, 1e-6),
    height / Math.max(tr + br, 1e-6),
  )
  return [tl * f, tr * f, br * f, bl * f]
}

export interface EdgeSample {
  /** 가장자리에서 안쪽으로 잰 거리 (px). 음수면 도형 밖. */
  inside: number
  /** 가장자리에서 안쪽을 향하는 단위 벡터. */
  nx: number
  ny: number
}

/**
 * 둥근 사각형의 가장자리까지 거리와 안쪽 방향.
 * (px, py)는 도형 중심 기준 좌표. 결과는 `out`에 써서 할당을 피한다.
 */
export function sampleEdge(px: number, py: number, hx: number, hy: number, radii: Radii, out: EdgeSample): EdgeSample {
  const r = px < 0 ? (py < 0 ? radii[0] : radii[3]) : py < 0 ? radii[1] : radii[2]
  const sx = px < 0 ? -1 : 1
  const sy = py < 0 ? -1 : 1
  const qx = Math.abs(px) - (hx - r)
  const qy = Math.abs(py) - (hy - r)
  if (qx > 0 && qy > 0) {
    // 모서리 원호 구간
    const len = Math.sqrt(qx * qx + qy * qy)
    out.inside = r - len
    out.nx = len > 1e-6 ? (-sx * qx) / len : 0
    out.ny = len > 1e-6 ? (-sy * qy) / len : 0
  } else if (qx > qy) {
    out.inside = r - qx
    out.nx = -sx
    out.ny = 0
  } else {
    out.inside = r - qy
    out.nx = 0
    out.ny = -sy
  }
  return out
}
