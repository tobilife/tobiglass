import { describe, expect, it } from 'vitest'

import { bmpUrl, cssImage } from '../src/dom/filter'

describe('bmpUrl', () => {
  it('writes a bottom-up 24-bit BMP with the map pixels in BGR order and rows padded to four bytes', () => {
    // 3×2 맵: 화소마다 다른 값
    const data = new Uint8ClampedArray(3 * 2 * 4)
    for (let i = 0; i < 6; i++) data.set([10 * i, 10 * i + 1, 10 * i + 2, 255], i * 4)
    const url = bmpUrl({ data, width: 3, height: 2 })
    expect(url.startsWith('data:image/bmp;base64,')).toBe(true)
    const bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0))
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length)
    expect(String.fromCharCode(bytes[0]!, bytes[1]!)).toBe('BM')
    // 한 줄 9바이트 → 12바이트
    expect(view.getUint32(2, true)).toBe(54 + 24)
    expect(view.getUint32(10, true)).toBe(54)
    expect([view.getInt32(18, true), view.getInt32(22, true), view.getUint16(28, true), view.getUint32(30, true)]).toEqual([3, 2, 24, 0])
    // 첫 줄은 맵의 아래 줄
    const at = (x: number, y: number) => Array.from(bytes.subarray(54 + (1 - y) * 12 + x * 3, 54 + (1 - y) * 12 + x * 3 + 3))
    expect(at(0, 0)).toEqual([2, 1, 0])
    expect(at(2, 1)).toEqual([52, 51, 50])
    // 줄 끝 채움은 0
    expect(Array.from(bytes.subarray(54 + 9, 54 + 12))).toEqual([0, 0, 0])
  })

  it('with alpha, writes a V4 header with channel masks and the alpha byte', () => {
    const data = new Uint8ClampedArray([255, 255, 255, 0, 255, 255, 255, 128, 255, 255, 255, 255])
    const url = bmpUrl({ data, width: 3, height: 1 }, true)
    const bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0))
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length)
    expect([view.getUint32(2, true), view.getUint32(10, true), view.getUint32(14, true)]).toEqual([122 + 12, 122, 108])
    // BI_BITFIELDS, 마스크 R G B A
    expect([view.getUint32(30, true), view.getUint32(54, true), view.getUint32(58, true), view.getUint32(62, true), view.getUint32(66, true)]).toEqual([3, 0xff0000, 0xff00, 0xff, 0xff000000])
    expect(Array.from(bytes.subarray(122))).toEqual([255, 255, 255, 0, 255, 255, 255, 128, 255, 255, 255, 255])
  })

  it('pads base64 like the standard encoder for every length', () => {
    for (const [w, h] of [[1, 1], [1, 2], [3, 1], [5, 7]] as const) {
      const data = new Uint8ClampedArray(w * h * 4).map((_, i) => (i * 37) & 255)
      const body = bmpUrl({ data, width: w, height: h }).split(',')[1]!
      expect(btoa(atob(body))).toBe(body)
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

