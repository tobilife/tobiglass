import { describe, expect, it } from 'vitest'

import { buildDisplacementMap, buildDisplacementTiles, buildSpecularMap, buildSpecularTiles, DEFAULT_SPECULAR, span, type Place, type RasterMap, type Tiles } from '../src/core/map'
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
    // 칸 수가 홀수: 가운데 줄은 자기 자신의 거울이다
    ['an odd number of cells', { width: 97, height: 63, radii: uniformRadii(20) }, 1],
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

// 조각을 W×H로 다시 맞춘다: 'mid' 조각은 늘이고, 덮이지 않은 곳은 `fill`(RGBA를 한 32비트 값으로)
function assemble(set: Tiles, width: number, height: number, fill: number): RasterMap {
  const res = set.resolution
  const w = Math.round(width * res)
  const h = Math.round(height * res)
  const c = set.size * res
  const out = new Uint32Array(w * h).fill(fill)
  // 필터와 CSS가 쓰는 자리 그대로 (띠는 모서리 밑으로 한 칸 들어가고, 모서리가 그 위를 덮는다)
  for (const { map, x: px, y: py } of set.pieces) {
    const src = new Uint32Array(map.data.buffer)
    const [x0, xn] = span(px, w, c)
    const [y0, yn] = span(py, h, c)
    for (let y = y0; y < y0 + yn; y++) {
      for (let x = x0; x < x0 + xn; x++) {
        // 늘인 축은 한 칸뿐이다
        const sx = map.width === 1 ? 0 : x - x0
        const sy = map.height === 1 ? 0 : y - y0
        out[y * w + x] = src[sy * map.width + sx]!
      }
    }
  }
  return { data: new Uint8ClampedArray(out.buffer), width: w, height: h }
}

// 다른 화소 가운데, 두 변에서 정확히 같은 거리에 있지 않은 것 (같은 거리면 어느 변을 고르든 맞다:
// 부동소수점 반올림만으로 고르는 변이 갈린다)
function offTies(got: Uint8ClampedArray, want: Uint8ClampedArray, shape: Shape, res = 1): string[] {
  const w = shape.width * res
  const out: string[] = []
  const radii = fitRadii(shape.width, shape.height, shape.radii)
  for (let i = 0; i < got.length; i += 4) {
    if (got[i] === want[i] && got[i + 1] === want[i + 1] && got[i + 2] === want[i + 2] && got[i + 3] === want[i + 3]) continue
    const x = (i >> 2) % w
    const y = Math.floor((i >> 2) / w)
    const px = (x + 0.5) / res - shape.width / 2
    const py = (y + 0.5) / res - shape.height / 2
    const r = px < 0 ? (py < 0 ? radii[0] : radii[3]) : py < 0 ? radii[1] : radii[2]
    const qx = Math.abs(px) - (shape.width / 2 - r)
    const qy = Math.abs(py) - (shape.height / 2 - r)
    if (Math.abs(qx - qy) > 1e-6 || (qx > 0 && qy > 0)) out.push(`${x},${y}`)
  }
  return out.slice(0, 5)
}

describe('nine-slice maps', () => {
  const NEUTRAL = new Uint32Array(new Uint8ClampedArray([128, 128, 128, 255]).buffer)[0]!
  const CLEAR = new Uint32Array(new Uint8ClampedArray([255, 255, 255, 0]).buffer)[0]!
  const shapes: Array<[string, Shape]> = [
    ['a wide panel', { width: 900, height: 500, radii: uniformRadii(40) }],
    ['a pill', { width: 160, height: 44, radii: uniformRadii(22) }],
    ['a tall pill', { width: 44, height: 200, radii: uniformRadii(22) }],
    ['corners that shrink to fit', { width: 400, height: 60, radii: uniformRadii(50) }],
    ['a fractional height', { width: 300, height: 47.5, radii: uniformRadii(12) }],
    ['a circle', { width: 97, height: 97, radii: uniformRadii(48) }],
    ['uneven corners', { width: 300, height: 200, radii: [4, 60, 0, 90] }],
    ['fractional radii', { width: 240, height: 120, radii: [12.5, 30.25, 7, 0] }],
    ['square corners', { width: 200, height: 90, radii: uniformRadii(0) }],
  ]
  for (const [name, shape] of shapes) {
    it(`put back together, they are the full map pixel for pixel: ${name}`, () => {
      for (const bevel of [0, 6, 24, 40]) {
        const optics = { ...DEFAULT_OPTICS, bevel }
        const set = buildDisplacementTiles(shape, optics)
        const full = buildDisplacementMap(shape, optics, 1)
        expect(set).not.toBeNull()
        const got = assemble(set!, shape.width, shape.height, NEUTRAL).data
        expect(offTies(got, full.data, shape)).toEqual([])
      }
      for (const res of [1, 2]) {
        for (const specular of [DEFAULT_SPECULAR, { angle: 120, intensity: 1, width: 4 }]) {
          const set = buildSpecularTiles(shape, specular, res)
          expect(set).not.toBeNull()
          expect(offTies(assemble(set!, shape.width, shape.height, CLEAR).data, buildSpecularMap(shape, specular, res).data, shape, res)).toEqual([])
        }
      }
    })
  }

  it('do not depend on the size, and are small', () => {
    const a = buildDisplacementTiles({ width: 300, height: 200, radii: uniformRadii(24) }, { ...DEFAULT_OPTICS, bevel: 24 })!
    const b = buildDisplacementTiles({ width: 1200, height: 900, radii: uniformRadii(24) }, { ...DEFAULT_OPTICS, bevel: 24 })!
    expect(a.pieces.map((p) => Array.from(p.map.data))).toEqual(b.pieces.map((p) => Array.from(p.map.data)))
    expect(a.pieces.reduce((sum, p) => sum + p.map.width * p.map.height, 0)).toBeLessThan(4 * 25 * 25 + 4 * 25 + 1)
  })

  it('cut only the long side of a pill, and give way to the full map when both sides are short', () => {
    const pill = buildDisplacementTiles({ width: 160, height: 44, radii: uniformRadii(22) }, { ...DEFAULT_OPTICS, bevel: 16 })!
    expect(pill.pieces.map((p) => [p.x, p.y])).toEqual([['mid', 'all'], ['start', 'all'], ['end', 'all']])
    expect(buildDisplacementTiles({ width: 30, height: 30, radii: uniformRadii(20) }, { ...DEFAULT_OPTICS, bevel: 16 })).toBeNull()
    expect(buildSpecularTiles({ width: 300, height: 200, radii: uniformRadii(8) }, DEFAULT_SPECULAR, 1.5)).toBeNull()
  })
})
