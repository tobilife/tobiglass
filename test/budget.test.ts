// @vitest-environment node
import { describe, expect, it } from 'vitest'

import { nextBudget } from '../src/dom/glass'

describe('adaptive glass budget', () => {
  it('never climbs above the ceiling the page set', () => {
    // setGlassBudget(0)으로 끈 예산은 느린 프레임에도 0으로 남는다
    expect(nextBudget(40, 16.7, 0, 0)).toBe(0)
    expect(nextBudget(40, 16.7, 0.2, 0.2)).toBe(0.2)
    expect(nextBudget(10, 16.7, 1.5, 1.5)).toBe(1.5)
  })

  it('lowers on late frames and recovers on fast ones at 60 Hz', () => {
    expect(nextBudget(30, 16.7, 1.5, 1.5)).toBeCloseTo(1.05)
    expect(nextBudget(30, 16.7, 0.3, 1.5)).toBe(0.25)
    expect(nextBudget(16.7, 16.7, 1, 1.5)).toBeCloseTo(1.15)
    expect(nextBudget(20, 16.7, 1, 1.5)).toBe(1)
  })

  it('judges a 30 Hz display against its own refresh rate', () => {
    expect(nextBudget(33.3, 33.3, 1, 1.5)).toBeCloseTo(1.15)
    expect(nextBudget(66.7, 33.3, 1, 1.5)).toBeCloseTo(0.7)
  })
})
