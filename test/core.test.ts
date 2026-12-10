import { describe, expect, it } from 'vitest'

import { buildDisplacementMap, buildSpecularMap, DEFAULT_SPECULAR } from '../src/core/map'
import { fitRadii, sampleEdge, uniformRadii, type EdgeSample, type Shape } from '../src/core/math'
import { DEFAULT_OPTICS, displacementCurve, heightAt, sampleCurve, type Profile } from '../src/core/optics'
import * as slow from './reference/map-slow'
import { Spring, SPRING_SNAPPY, SPRING_WOBBLY } from '../src/core/spring'

const edge = (): EdgeSample => ({ inside: 0, nx: 0, ny: 0 })

describe('fitRadii', () => {
  it('keeps radii that fit', () => {
    expect(fitRadii(100, 50, [10, 10, 10, 10])).toEqual([10, 10, 10, 10])
  })
  it('scales oversized radii down like CSS does', () => {
    expect(fitRadii(100, 40, uniformRadii(999))).toEqual([20, 20, 20, 20])
  })
  it('treats negative and non-finite values as zero', () => {
    expect(fitRadii(100, 40, [-5, Number.NaN, 8, Infinity])[0]).toBe(0)
    expect(fitRadii(100, 40, [-5, Number.NaN, 8, 4])).toEqual([0, 0, 8, 4])
  })
})

describe('sampleEdge', () => {
  const r = uniformRadii(20)
  it('measures distance from a straight edge and points inward', () => {
    const s = sampleEdge(-45, 0, 50, 30, r, edge())
    expect(s.inside).toBeCloseTo(5)
    expect(s.nx).toBe(1)
    expect(s.ny).toBe(0)
  })
  it('measures along the corner arc', () => {
    // 좌상 모서리 원의 중심은 (-30, -10). 대각선으로 10만큼 나간 점은 원호에서 10 안쪽.
    const d = 10 / Math.SQRT2
    const s = sampleEdge(-30 - d, -10 - d, 50, 30, r, edge())
    expect(s.inside).toBeCloseTo(10)
    expect(s.nx).toBeCloseTo(Math.SQRT1_2)
    expect(s.ny).toBeCloseTo(Math.SQRT1_2)
  })
  it('is negative outside the shape', () => {
    expect(sampleEdge(-49.5, -29.5, 50, 30, r, edge()).inside).toBeLessThan(0)
    expect(sampleEdge(60, 0, 50, 30, r, edge()).inside).toBeLessThan(0)
  })
  it('uses the radius of the quadrant the point is in', () => {
    const mixed = [0, 20, 0, 0] as const
    expect(sampleEdge(-49.5, -29.5, 50, 30, mixed, edge()).inside).toBeGreaterThan(0)
    expect(sampleEdge(49.5, -29.5, 50, 30, mixed, edge()).inside).toBeLessThan(0)
  })
})

describe('optics', () => {
  const profiles: Profile[] = ['convex', 'circle', 'lip']
  it.each(profiles)('%s rises from 0 at the edge', (profile) => {
    expect(heightAt(profile, 0)).toBeCloseTo(0)
    expect(heightAt(profile, 0.5)).toBeGreaterThan(0.5)
    expect(heightAt(profile, -1)).toBeCloseTo(0)
  })
  it('convex and circle end flat at full height', () => {
    expect(heightAt('convex', 1)).toBeCloseTo(1)
    expect(heightAt('circle', 1)).toBeCloseTo(1)
    expect(heightAt('lip', 1)).toBeCloseTo(0.7)
  })
  it.each(profiles)('%s curve is finite and zero at both ends', (profile) => {
    const curve = displacementCurve({ ...DEFAULT_OPTICS, profile })
    expect(curve.values[0]).toBe(0)
    expect(curve.values[curve.values.length - 1]).toBe(0)
    expect(curve.max).toBeGreaterThan(0)
    for (const v of curve.values) expect(Number.isFinite(v)).toBe(true)
  })
  it('convex only pulls inward; lip also pushes outward', () => {
    expect(Math.min(...displacementCurve({ ...DEFAULT_OPTICS, profile: 'convex' }).values)).toBeGreaterThanOrEqual(0)
    expect(Math.min(...displacementCurve({ ...DEFAULT_OPTICS, profile: 'lip' }).values)).toBeLessThan(0)
  })
  it('bends more with a higher index and not at all at 1', () => {
    const at = (ior: number) => displacementCurve({ ...DEFAULT_OPTICS, ior }).max
    expect(at(1)).toBeCloseTo(0)
    expect(at(1.33)).toBeLessThan(at(1.5))
    expect(at(1.5)).toBeLessThan(at(2.4))
  })
  it('never bends further than the glass is thick (Snell bound)', () => {
    const o = { ...DEFAULT_OPTICS, depth: 30 }
    // 굴절각 차이는 90° − asin(1/n)을 넘지 못한다
    const bound = o.depth * Math.tan(Math.PI / 2 - Math.asin(1 / o.ior))
    expect(displacementCurve(o).max).toBeLessThan(bound)
  })
  it('scales with depth', () => {
    const at = (depth: number) => displacementCurve({ ...DEFAULT_OPTICS, depth }).max
    expect(at(0)).toBe(0)
    expect(at(40)).toBeGreaterThan(at(20))
  })
  it('sampleCurve interpolates and clamps', () => {
    const curve = { values: new Float32Array([0, 10, 0]), max: 10 }
    expect(sampleCurve(curve, 0.25)).toBeCloseTo(5)
    expect(sampleCurve(curve, 0.5)).toBeCloseTo(10)
    expect(sampleCurve(curve, 2)).toBeCloseTo(0)
    expect(sampleCurve(curve, -2)).toBeCloseTo(0)
  })
})

describe('buildDisplacementMap', () => {
  const shape = { width: 120, height: 60, radii: uniformRadii(30) }
  const map = buildDisplacementMap(shape, DEFAULT_OPTICS)
  const px = (x: number, y: number) => {
    const i = (y * map.width + x) * 4
    return [map.data[i], map.data[i + 1], map.data[i + 2], map.data[i + 3]]
  }
  it('has one cell per CSS px and is opaque', () => {
    expect(map.width).toBe(120)
    expect(map.height).toBe(60)
    expect(px(60, 30)[3]).toBe(255)
  })
  it('is neutral in the middle and outside the rounded corner', () => {
    expect(px(60, 30)).toEqual([128, 128, 128, 255])
    expect(px(0, 0)).toEqual([128, 128, 128, 255])
  })
  it('pulls inward on every side', () => {
    expect(px(4, 30)[0]).toBeGreaterThan(128) // 왼쪽 가장자리: +x
    expect(px(115, 30)[0]).toBeLessThan(128) // 오른쪽: −x
    expect(px(60, 4)[1]).toBeGreaterThan(128) // 위: +y
    expect(px(60, 55)[1]).toBeLessThan(128) // 아래: −y
  })
  it('is mirror symmetric', () => {
    for (const [x, y] of [[4, 30], [10, 12], [30, 3]] as const) {
      const a = px(x, y)
      const b = px(map.width - 1 - x, y)
      expect(a[0]! - 128).toBeCloseTo(-(b[0]! - 128), -0.5)
      expect(a[1]).toBe(b[1])
    }
  })
  it('decodes back to the physical maximum', () => {
    // 가장 큰 값은 128 ± 127이고, scale을 곱하면 max px가 된다
    let peak = 0
    for (let i = 0; i < map.data.length; i += 4) peak = Math.max(peak, Math.abs(map.data[i]! - 128), Math.abs(map.data[i + 1]! - 128))
    expect(peak).toBeGreaterThan(120)
    expect((peak / 255) * map.scale).toBeCloseTo(map.max, 0)
  })
  it('is flat when there is nothing to bend', () => {
    for (const optics of [{ ...DEFAULT_OPTICS, bevel: 0 }, { ...DEFAULT_OPTICS, depth: 0 }, { ...DEFAULT_OPTICS, ior: 1 }]) {
      const flat = buildDisplacementMap(shape, optics)
      expect(flat.scale).toBe(0)
      expect(flat.data.every((v, i) => (i % 4 === 3 ? v === 255 : v === 128))).toBe(true)
    }
  })
  it('honours resolution and never returns an empty map', () => {
    const half = buildDisplacementMap(shape, DEFAULT_OPTICS, 0.5)
    expect([half.width, half.height]).toEqual([60, 30])
    expect(half.scale).toBeCloseTo(map.scale)
    const tiny = buildDisplacementMap({ width: 0.2, height: 0.2, radii: uniformRadii(0) }, DEFAULT_OPTICS)
    expect([tiny.width, tiny.height]).toEqual([1, 1])
  })
  it('clamps a bevel wider than the shape', () => {
    const wide = buildDisplacementMap(shape, { ...DEFAULT_OPTICS, bevel: 500 })
    expect(Number.isFinite(wide.scale)).toBe(true)
    expect(wide.scale).toBeGreaterThan(0)
  })
})

describe('buildSpecularMap', () => {
  const shape = { width: 80, height: 80, radii: uniformRadii(40) }
  const alphaAt = (map: ReturnType<typeof buildSpecularMap>, x: number, y: number) => map.data[(y * map.width + x) * 4 + 3]!
  it('lights the rim facing the light most, and the opposite rim less', () => {
    const map = buildSpecularMap(shape, { angle: 0, intensity: 1, width: 2 })
    const top = alphaAt(map, 40, 1)
    const bottom = alphaAt(map, 40, 78)
    const side = alphaAt(map, 1, 40)
    expect(top).toBeGreaterThan(bottom)
    expect(bottom).toBeGreaterThan(side)
    expect(alphaAt(map, 40, 40)).toBe(0)
    expect(alphaAt(map, 0, 0)).toBe(0)
  })
  it('follows the light angle', () => {
    const map = buildSpecularMap(shape, { angle: 90, intensity: 1, width: 2 })
    expect(alphaAt(map, 78, 40)).toBeGreaterThan(alphaAt(map, 1, 40))
  })
  it('is empty at zero intensity and scales with resolution', () => {
    const none = buildSpecularMap(shape, { angle: 0, intensity: 0, width: 2 }, 2)
    expect(none.width).toBe(160)
    expect(none.data.every((v, i) => (i % 4 === 3 ? v === 0 : v === 255))).toBe(true)
  })
})

describe('Spring', () => {
  const settle = (spring: Spring, dt: number, limit = 2000) => {
    let frames = 0
    while (spring.step(dt) && frames < limit) frames++
    return frames
  }
  it('settles exactly on its target', () => {
    const spring = new Spring(0, SPRING_SNAPPY)
    spring.target = 1
    expect(settle(spring, 1 / 60)).toBeLessThan(120)
    expect(spring.value).toBe(1)
    expect(spring.velocity).toBe(0)
  })
  it('a wobbly spring overshoots, a snappy one barely does', () => {
    const peak = (config: typeof SPRING_SNAPPY) => {
      const spring = new Spring(0, config)
      spring.target = 1
      let max = 0
      for (let i = 0; i < 600 && spring.step(1 / 120); i++) max = Math.max(max, spring.value)
      return max
    }
    expect(peak(SPRING_WOBBLY)).toBeGreaterThan(1.1)
    expect(peak(SPRING_SNAPPY)).toBeLessThan(1.1)
  })
  it('is frame-rate independent', () => {
    const run = (dt: number) => {
      const spring = new Spring(0, SPRING_WOBBLY)
      spring.target = 1
      for (let t = 0; t < 0.2 - 1e-9; t += dt) spring.step(dt)
      return spring.value
    }
    expect(run(1 / 30)).toBeCloseTo(run(1 / 120), 2)
  })
  it('stays stable through a long frame and ignores negative time', () => {
    const spring = new Spring(0, SPRING_WOBBLY)
    spring.target = 1
    spring.step(5)
    expect(Number.isFinite(spring.value)).toBe(true)
    expect(Math.abs(spring.value)).toBeLessThan(3)
    const before = spring.value
    spring.step(-1)
    expect(spring.value).toBe(before)
  })
  it('snap moves at once', () => {
    const spring = new Spring(0)
    spring.target = 5
    spring.snap()
    expect(spring.value).toBe(5)
    expect(spring.resting).toBe(true)
  })
})

describe('maps skip the interior without changing a pixel', () => {
  const shapes: Array<[string, Shape, number]> = [
    ['a wide panel', { width: 360, height: 200, radii: uniformRadii(28) }, 1],
    ['a pill', { width: 160, height: 44, radii: uniformRadii(22) }, 2],
    ['a circle', { width: 96, height: 96, radii: uniformRadii(48) }, 1.5],
    ['uneven corners', { width: 300, height: 180, radii: [4, 60, 0, 90] }, 1],
    ['smaller than its bevel', { width: 20, height: 14, radii: uniformRadii(7) }, 3],
    ['a fractional size', { width: 201.4, height: 133.7, radii: uniformRadii(18.5) }, 0.75],
  ]
  for (const [name, shape, resolution] of shapes) {
    it(`matches the every-pixel reference: ${name}`, () => {
      for (const bevel of [0, 6, 16, 40]) {
        const optics = { ...DEFAULT_OPTICS, bevel }
        expect(Array.from(buildDisplacementMap(shape, optics, resolution).data)).toEqual(Array.from(slow.buildDisplacementMap(shape, optics, resolution).data))
      }
      for (const specular of [DEFAULT_SPECULAR, { angle: 120, intensity: 1, width: 4 }, { angle: 0, intensity: 0.3, width: 0.25 }]) {
        expect(Array.from(buildSpecularMap(shape, specular, resolution).data)).toEqual(Array.from(slow.buildSpecularMap(shape, specular, resolution).data))
      }
    })
  }

  it('a no-refraction map is all neutral', () => {
    const map = buildDisplacementMap({ width: 50, height: 30, radii: uniformRadii(8) }, { ...DEFAULT_OPTICS, bevel: 0 })
    expect(map.scale).toBe(0)
    for (let i = 0; i < map.data.length; i += 4) expect(Array.from(map.data.slice(i, i + 4))).toEqual([128, 128, 128, 255])
  })
})
