import { describe, expect, it } from 'vitest'
import { linearLine, parseAngle, parseGradient, parseLen, parsePosition, placeStops, radialSize, splitTop } from '../src/webgl/css'
import { CURVE_SAMPLES, FRAGMENT } from '../src/webgl/shader'

describe('computed CSS values for the WebGL painter', () => {
  it('splits only at the top level', () => {
    expect(splitTop('linear-gradient(rgb(1, 2, 3), red), url("a,b.png")')).toEqual(['linear-gradient(rgb(1, 2, 3), red)', 'url("a,b.png")'])
    expect(splitTop('rgb(0 0 0 / 0.5) 10% 20%', ' ')).toEqual(['rgb(0 0 0 / 0.5)', '10%', '20%'])
  })

  it('reads lengths, calc() sums and angles', () => {
    expect(parseLen('12px')).toEqual({ px: 12, pct: 0 })
    expect(parseLen('50%')).toEqual({ px: 0, pct: 50 })
    expect(parseLen('calc(50% + 10px)')).toEqual({ px: 10, pct: 50 })
    expect(parseLen('calc(100% - 4px)')).toEqual({ px: -4, pct: 100 })
    expect(parseLen('2em')).toBeNull()
    expect(parseAngle('0.25turn')).toBe(90)
    expect(parseAngle('to right')).toBe(90)
    expect(parseAngle('to top')).toBe(0)
    // 정사각형의 대각선은 45도
    expect(parseAngle('to bottom right', 100, 100)).toBeCloseTo(135)
    expect(parsePosition('top left')).toEqual([
      { px: 0, pct: 0 },
      { px: 0, pct: 0 },
    ])
  })

  it('parses the gradients engines report', () => {
    const chrome = parseGradient('linear-gradient(135deg, rgb(10, 20, 30) 0%, rgba(0, 0, 0, 0) 100%)')!
    expect(chrome.kind).toBe('linear')
    expect(chrome.direction).toBe('135deg')
    expect(chrome.stops.map((s) => s.color)).toEqual(['rgb(10, 20, 30)', 'rgba(0, 0, 0, 0)'])
    // 방향이 없는 꼴, 위치가 둘인 정지점, 색 힌트
    const plain = parseGradient('linear-gradient(red, blue 20% 40%, 60%, green)')!
    expect(plain.direction).toBe('')
    expect(plain.stops.map((s) => [s.color, s.at?.pct ?? null])).toEqual([
      ['red', null],
      ['blue', 20],
      ['blue', 40],
      ['green', null],
    ])
    const radial = parseGradient('radial-gradient(60% 80% at 20% 0%, color(srgb 1 0 0) 0%, transparent 70%)')!
    expect(radial.kind).toBe('radial')
    expect(radial.shape).toBe('60% 80%')
    expect(radial.position).toEqual([
      { px: 0, pct: 20 },
      { px: 0, pct: 0 },
    ])
    expect(radial.stops[0]!.color).toBe('color(srgb 1 0 0)')
    const conic = parseGradient('conic-gradient(from 90deg at 50% 50%, red, blue)')!
    expect(conic.direction).toBe('90deg')
    expect(parseGradient('repeating-linear-gradient(45deg, red 0px, red 4px, blue 4px, blue 8px)')!.repeating).toBe(true)
    expect(parseGradient('url(a.png)')).toBeNull()
  })

  it('places stops by the CSS rules', () => {
    const at = (s: string) => placeStops(parseGradient(s)!.stops, 200).map((p) => +p.offset.toFixed(3))
    expect(at('linear-gradient(red, green, blue)')).toEqual([0, 0.5, 1])
    // 앞보다 작은 위치는 앞으로 올리고, px는 선의 길이로 나눈다
    expect(at('linear-gradient(red 50%, green 20%, blue 150px)')).toEqual([0.5, 0.5, 0.75])
    expect(at('linear-gradient(red 10%, green, blue, white 70%)')).toEqual([0.1, 0.3, 0.5, 0.7])
  })

  it('finds the gradient line and the radial size', () => {
    const down = linearLine(180, 100, 50)
    expect([down.x0, down.y0, down.x1, down.y1, down.length].map((v) => Math.round(v * 1000) / 1000 + 0)).toEqual([50, 0, 50, 50, 50])
    const right = linearLine(90, 100, 50)
    expect(right.x0).toBeCloseTo(0)
    expect(right.x1).toBeCloseTo(100)
    const g = parseGradient('radial-gradient(circle at 0% 0%, red, blue)')!
    const r = radialSize(g, 30, 40)
    // 가장 먼 모서리까지
    expect(r.rx).toBeCloseTo(50)
    expect(radialSize(parseGradient('radial-gradient(closest-side, red, blue)')!, 100, 40)).toEqual({ cx: 50, cy: 20, rx: 50, ry: 20 })
  })
})

describe('refraction shader', () => {
  it('reads the curve array it is given', () => {
    expect(FRAGMENT).toContain(`uniform float uCurve[${CURVE_SAMPLES}]`)
    expect(FRAGMENT.startsWith('#version 300 es')).toBe(true)
  })
})

describe('repeating gradients', () => {
  it('repeat one period across a longer line', async () => {
    const { repeatStops } = await import('../src/webgl/paint')
    // 주기 0.25가 0–1을 덮도록 네 번, 앞쪽으로는 한 번 더 (첫 정지점이 0.1이라)
    const { stops, t0, t1 } = repeatStops(
      [
        { color: 'red', offset: 0.1 },
        { color: 'blue', offset: 0.35 },
      ],
      -Infinity,
    )
    expect(t0).toBeCloseTo(-0.15)
    expect(t1).toBeCloseTo(1.1)
    expect(stops.length).toBe(10)
    expect(stops[0]!.offset).toBe(0)
    expect(stops.at(-1)!.offset).toBeCloseTo(1)
  })
})

describe('when the WebGL path takes a new picture', () => {
  const r = (x: number, y: number, w: number, h: number) => ({ x, y, w, h })

  it('captures when asked, when there is no picture, or when a glass leaves it', async () => {
    const { needsCapture } = await import('../src/webgl/schedule')
    expect(needsCapture({ dirty: true, captured: r(0, 0, 100, 100), needs: [] })).toBe(true)
    expect(needsCapture({ dirty: false, captured: null, needs: [r(0, 0, 1, 1)] })).toBe(true)
    expect(needsCapture({ dirty: false, captured: r(0, 0, 100, 100), needs: [r(10, 10, 50, 50)] })).toBe(false)
    expect(needsCapture({ dirty: false, captured: r(0, 0, 100, 100), needs: [r(10, 10, 50, 50), r(60, 60, 50, 50)] })).toBe(true)
  })

  it('moves the picture on a document scroll and captures on any other scroll', async () => {
    const { scrollCaptures } = await import('../src/webgl/schedule')
    expect(scrollCaptures(true, false)).toBe(false)
    // 고정 요소가 든 그림은 스크롤하면 달라진다
    expect(scrollCaptures(true, true)).toBe(true)
    // 안쪽 스크롤 영역은 그 안의 내용이 움직인다
    expect(scrollCaptures(false, false)).toBe(true)
  })

  it('adds one viewport ahead in the scroll direction, within the document', async () => {
    const { withMargin } = await import('../src/webgl/schedule')
    const base = { region: r(0, 1000, 400, 100), viewport: 800, documentHeight: 5000, scale: 1, budget: 8e6, maxTexture: 8192 }
    expect(withMargin({ ...base, direction: 1 })).toEqual(r(0, 1000, 400, 900))
    expect(withMargin({ ...base, direction: -1 })).toEqual(r(0, 200, 400, 900))
    expect(withMargin({ ...base, direction: 0 })).toEqual(r(0, 600, 400, 900))
    // 문서 끝을 넘지 않는다
    expect(withMargin({ ...base, region: r(0, 4800, 400, 100), direction: 1 })).toEqual(r(0, 4800, 400, 200))
    expect(withMargin({ ...base, region: r(0, 100, 400, 100), direction: -1 })).toEqual(r(0, 0, 400, 200))
  })

  it('never lowers the resolution or passes the texture size for the margin', async () => {
    const { withMargin } = await import('../src/webgl/schedule')
    const base = { region: r(0, 0, 1000, 1000), viewport: 800, documentHeight: 10000, direction: 1 as const }
    // 화소 예산: 1000 × (1000 + m) × 4 ≤ 4.8e6 → m ≤ 200
    expect(withMargin({ ...base, scale: 2, budget: 4.8e6, maxTexture: 8192 }).h).toBe(1200)
    // 텍스처: (1000 + m) × 2 ≤ 2400 → m ≤ 200
    expect(withMargin({ ...base, scale: 2, budget: 1e9, maxTexture: 2400 }).h).toBe(1200)
    // 남는 자리가 없으면 그대로
    expect(withMargin({ ...base, scale: 2, budget: 4e6, maxTexture: 8192 })).toEqual(base.region)
  })

  it('rests after a slow capture for twice its cost', async () => {
    const { nextAllowed } = await import('../src/webgl/schedule')
    expect(nextAllowed(100, 4)).toBe(0)
    expect(nextAllowed(100, 20)).toBe(140)
  })
})
