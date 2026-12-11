// 품질 검사의 화소 계산: 브라우저 없이 돈다.
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { luminance, ratio, required, textContrast } from './lib/quality.mjs'

const solid = (w, h, rgb) => {
  const data = new Uint8Array(w * h * 4)
  for (let i = 0; i < data.length; i += 4) data.set([...rgb, 255], i)
  return { width: w, height: h, data }
}

describe('contrast math', () => {
  it('matches WCAG for black on white and grey on white', () => {
    assert.equal(ratio(luminance(0, 0, 0), luminance(255, 255, 255)), 21)
    // #767676 on white is the classic 4.54:1
    assert.ok(Math.abs(ratio(luminance(118, 118, 118), luminance(255, 255, 255)) - 4.54) < 0.01)
  })

  it('uses 3:1 for large text only', () => {
    assert.equal(required(24, 400), 3)
    assert.equal(required(19, 700), 3)
    assert.equal(required(19, 600), 4.5)
    assert.equal(required(16, 700), 4.5)
  })

  it('reads the pixels behind the text and blends translucent ink', () => {
    const white = solid(40, 20, [255, 255, 255])
    const box = { x: 0, y: 0, width: 40, height: 20 }
    assert.equal(textContrast(white, box, [0, 0, 0, 1]), 21)
    // half-transparent black over white is #808080: about 3.95:1
    assert.ok(Math.abs(textContrast(white, box, [0, 0, 0, 0.5]) - 3.95) < 0.05)
  })

  it('judges against the worst fifth of a busy backdrop', () => {
    // dark text over a backdrop that is 70% white and 30% near-black
    const img = solid(10, 10, [255, 255, 255])
    for (let i = 0; i < 30; i++) img.data.set([20, 20, 20, 255], i * 4)
    const c = textContrast(img, { x: 0, y: 0, width: 10, height: 10 }, [0, 0, 0, 1])
    assert.ok(c < 1.5, `got ${c}`)
    // the same text over a backdrop with only 10% dark specks passes
    const speckled = solid(10, 10, [255, 255, 255])
    for (let i = 0; i < 10; i++) speckled.data.set([20, 20, 20, 255], i * 4)
    assert.equal(textContrast(speckled, { x: 0, y: 0, width: 10, height: 10 }, [0, 0, 0, 1]), 21)
  })

  it('clips boxes that leave the picture', () => {
    const img = solid(10, 10, [0, 0, 0])
    assert.equal(textContrast(img, { x: -5, y: 8, width: 30, height: 30 }, [255, 255, 255, 1]), 21)
    assert.equal(textContrast(img, { x: 20, y: 20, width: 5, height: 5 }, [255, 255, 255, 1]), null)
  })
})
