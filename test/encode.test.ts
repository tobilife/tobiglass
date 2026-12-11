import { describe, expect, it } from 'vitest'

import { cssImage, pngUrl } from '../src/dom/filter'

describe('pngUrl', () => {
  it('writes a PNG data URL whose base64 matches the standard encoder', () => {
    for (const [w, h] of [[1, 1], [1, 2], [3, 1], [5, 7], [41, 41]] as const) {
      const data = new Uint8ClampedArray(w * h * 4).map((_, i) => (i * 37) & 255)
      for (const channels of [2, 3] as const) {
        const url = pngUrl({ data, width: w, height: h }, channels)
        expect(url.startsWith('data:image/png;base64,')).toBe(true)
        const body = url.split(',')[1]!
        expect(btoa(atob(body))).toBe(body)
        const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0))
        // IHDR: 크기와 색 형식 (회색+알파 4, RGB 2)
        const view = new DataView(bytes.buffer)
        expect([view.getUint32(16), view.getUint32(20), bytes[25]]).toEqual([w, h, channels === 2 ? 4 : 2])
      }
    }
  })
})

describe('cssImage', () => {
  it('turns a rim-light strip into a gradient with a stop at every pixel centre', () => {
    // 위쪽 띠: 가로 1칸, 세로 4칸 (해상도 2 → 2 CSS px)
    const data = new Uint8ClampedArray(16)
    ;[0, 255, 51, 0].forEach((a, i) => data.set([255, 255, 255, a], i * 4))
    expect(cssImage({ data, width: 1, height: 4 }, 'mid', 'start', 2)).toBe(
      'linear-gradient(to bottom,rgb(255 255 255/0) 0.25px,rgb(255 255 255/1) 0.75px,rgb(255 255 255/0.2) 1.25px,rgb(255 255 255/0) 1.75px)',
    )
    // 왼쪽 띠는 가로로
    expect(cssImage({ data, width: 4, height: 1 }, 'start', 'mid', 1).startsWith('linear-gradient(to right,rgb(255 255 255/0) 0.5px,')).toBe(true)
  })
})

