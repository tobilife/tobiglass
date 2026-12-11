import { clamp } from './math'

/**
 * 유리 테두리(bevel)의 단면 모양.
 * - `convex`: 스쿼클 돔. 가장자리가 부드럽게 말려 올라가는 기본 유리.
 * - `circle`: 원호 단면. 가장자리 굴절이 더 급하다.
 * - `lip`: 테두리가 솟았다가 안쪽으로 살짝 꺼지는 렌즈 테. 바깥은 안으로, 안쪽은 밖으로 굽는다.
 */
export type Profile = 'convex' | 'circle' | 'lip'

export interface Optics {
  /** 굴절이 일어나는 테두리 폭 (px). */
  bevel: number
  /** 테두리 정점에서의 유리 두께 (px). 클수록 더 많이 굽는다. */
  depth: number
  /** 굴절률. 유리 1.5, 물 1.33, 다이아몬드 2.4. */
  ior: number
  profile: Profile
}

export const DEFAULT_OPTICS: Optics = { bevel: 16, depth: 24, ior: 1.5, profile: 'convex' }

const convex = (t: number) => Math.pow(1 - Math.pow(1 - t, 4), 0.25)

/** 테두리 안쪽으로 t(0=가장자리, 1=테두리 끝)만큼 들어간 지점의 표면 높이 (0–1). */
export function heightAt(profile: Profile, t: number): number {
  const x = clamp(t, 0, 1)
  switch (profile) {
    case 'circle':
      return Math.sqrt(1 - (1 - x) * (1 - x))
    case 'lip': {
      if (x < 0.5) return convex(x * 2)
      const u = (x - 0.5) * 2
      // 정점에서 매끄럽게 0.3만큼 꺼진다 (양 끝 기울기 0)
      return 1 - 0.3 * u * u * (3 - 2 * u)
    }
    default:
      return convex(x)
  }
}

export interface DisplacementCurve {
  /** t = i / (length - 1) 에서의 굴절 변위 (px, 양수 = 안쪽 것을 끌어온다). */
  values: Float32Array
  /** |변위|의 최댓값 (px). */
  max: number
}

/**
 * 스넬의 법칙으로 테두리 단면의 굴절 변위 곡선을 구한다.
 * 화면에 수직으로 들어온 광선이 기울어진 표면에서 꺾이고, 그 지점의 유리 두께만큼 진행하며 옆으로 밀린 거리.
 */
export function displacementCurve(optics: Optics, samples = 128): DisplacementCurve {
  // 같은 광학 값은 다시 계산하지 않는다: 유리마다, 그릴 때마다 불린다 (돌려준 곡선은 고치지 말 것)
  const key = `${optics.bevel}|${optics.depth}|${optics.ior}|${optics.profile}|${samples}`
  const hit = curves.get(key)
  if (hit) return hit
  const curve = computeCurve(optics, samples)
  curves.set(key, curve)
  if (curves.size > 32) curves.delete(curves.keys().next().value!)
  return curve
}

const curves = new Map<string, DisplacementCurve>()

function computeCurve(optics: Optics, samples: number): DisplacementCurve {
  const n = Math.max(2, Math.floor(samples))
  const bevel = Math.max(optics.bevel, 1e-3)
  const depth = Math.max(optics.depth, 0)
  const ior = Math.max(optics.ior, 1)
  const values = new Float32Array(n)
  const eps = 1e-3
  let max = 0
  for (let i = 0; i < n; i++) {
    const t = clamp(i / (n - 1), eps, 1 - eps)
    const h = heightAt(optics.profile, t)
    const dh = (heightAt(optics.profile, t + eps) - heightAt(optics.profile, t - eps)) / (2 * eps)
    const slope = (depth / bevel) * dh
    const incident = Math.atan(slope)
    const refracted = Math.asin(Math.sin(incident) / ior)
    const shift = h * depth * Math.tan(incident - refracted)
    // 양 끝은 정확히 0: 가장자리와 테두리 안쪽 경계에서 이음매가 생기지 않는다
    const v = i === 0 || i === n - 1 ? 0 : shift
    values[i] = v
    if (Math.abs(v) > max) max = Math.abs(v)
  }
  return { values, max }
}

/** 곡선을 t(0–1)에서 선형 보간해 읽는다. */
export function sampleCurve(curve: DisplacementCurve, t: number): number {
  const last = curve.values.length - 1
  const x = clamp(t, 0, 1) * last
  const i = Math.min(last - 1, Math.floor(x))
  const f = x - i
  return (curve.values[i] ?? 0) * (1 - f) + (curve.values[i + 1] ?? 0) * f
}
