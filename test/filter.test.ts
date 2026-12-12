import { describe, expect, it } from 'vitest'
import { bandWidth } from '../src/dom/filter'

// 굴절 띠의 경계가 기기 화소에 정확히 떨어지는지: 걸리면 이웃 영역과 한 줄이 두 번 그려진다
describe('bandWidth', () => {
  it('keeps the rim width at whole-number ratios', () => {
    expect(bandWidth(41, 1, (k) => k)).toBe(41)
    expect(bandWidth(41, 2, (k) => 300 - k)).toBe(41)
  })

  it('widens the band until its edge lands on a device pixel', () => {
    expect(bandWidth(41, 1.5, (k) => k)).toBe(42)
    expect(bandWidth(41, 1.25, (k) => k)).toBe(44)
    expect(bandWidth(41, 1.5, (k) => 401 - k)).toBe(41)
    expect(bandWidth(41, 1.5, (k) => 400 - k)).toBe(42)
  })

  it('gives up when no edge within reach lands on a device pixel', () => {
    // 확대 110%의 배율은 정확한 수가 아니다
    expect(bandWidth(41, 1.100000023841858, (k) => k)).toBe(0)
    expect(bandWidth(41, 1, (k) => 300.5 - k)).toBe(0)
  })
})
