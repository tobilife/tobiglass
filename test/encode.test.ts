import { describe, expect, it } from 'vitest'

import { buildDisplacementTiles, span, type RasterMap } from '../src/core/map'
import { uniformRadii, type Radii } from '../src/core/math'
import { DEFAULT_OPTICS } from '../src/core/optics'
import { bmpUrl, cssImage, placeOf, tileUrls } from '../src/dom/filter'

describe('bmpUrl', () => {
  it('writes a bottom-up 32-bit BMP with the map pixels in BGR order', () => {
    // 3×2 맵: 화소마다 다른 값
    const data = new Uint8ClampedArray(3 * 2 * 4)
    for (let i = 0; i < 6; i++) data.set([10 * i, 10 * i + 1, 10 * i + 2, 255], i * 4)
    const url = bmpUrl({ data, width: 3, height: 2 })
    expect(url.startsWith('data:image/bmp;base64,')).toBe(true)
    const bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0))
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length)
    expect(String.fromCharCode(bytes[0]!, bytes[1]!)).toBe('BM')
    expect(view.getUint32(2, true)).toBe(54 + 24)
    expect(view.getUint32(10, true)).toBe(54)
    expect([view.getInt32(18, true), view.getInt32(22, true), view.getUint16(28, true), view.getUint32(30, true)]).toEqual([3, 2, 32, 0])
    // 첫 줄은 맵의 아래 줄
    const at = (x: number, y: number) => Array.from(bytes.subarray(54 + ((1 - y) * 3 + x) * 4, 54 + ((1 - y) * 3 + x) * 4 + 3))
    expect(at(0, 0)).toEqual([2, 1, 0])
    expect(at(2, 1)).toEqual([52, 51, 50])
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


describe('tileUrls joins the four corners into one picture', () => {
  // 조각을 W×H로 다시 맞춘다 (필터·CSS와 같은 자리, 같은 순서: 뒤에 온 조각이 위)
  const paint = (pieces: { map: RasterMap; x: number; y: number; w: number; h: number }[], w: number, h: number) => {
    const out = new Uint32Array(w * h).fill(0x01020304)
    for (const { map, x, y, w: pw, h: ph } of pieces) {
      const src = new Uint32Array(map.data.buffer, map.data.byteOffset, map.width * map.height)
      for (let py = Math.max(0, y); py < Math.min(h, y + ph); py++) {
        for (let px = Math.max(0, x); px < Math.min(w, x + pw); px++) {
          const sx = map.width === 1 ? 0 : px - x
          const sy = map.height === 1 ? 0 : py - y
          out[py * w + px] = src[sy * map.width + sx]!
        }
      }
    }
    return out
  }
  for (const [name, shape] of [
    ['a wide panel', { width: 300, height: 140, radii: uniformRadii(24) }],
    ['uneven corners', { width: 260, height: 180, radii: [4, 40, 0, 60] as Radii }],
  ] as const) {
    it(`draws the same pixels as four separate corners: ${name}`, () => {
      const tiles = buildDisplacementTiles(shape, DEFAULT_OPTICS)!
      const maps = new Map<string, RasterMap>()
      const set = tileUrls(`test|${name}`, () => tiles, (map) => {
        const href = `m${maps.size}`
        maps.set(href, map)
        return href
      })
      const corners = set.pieces.filter((p) => p.shift)
      expect(corners.length).toBe(4)
      expect(new Set(corners.map((p) => p.href)).size).toBe(1)
      const { width: w, height: h } = shape
      const joined = paint(set.pieces.map((p) => {
        const [x, pw] = placeOf(p, 0, w, set.size)
        const [y, ph] = placeOf(p, 1, h, set.size)
        return { map: maps.get(p.href)!, x, y, w: pw, h: ph }
      }), w, h)
      const separate = paint(tiles.pieces.map((p) => {
        const [x, pw] = span(p.x, w, tiles.size)
        const [y, ph] = span(p.y, h, tiles.size)
        return { map: p.map, x, y, w: pw, h: ph }
      }), w, h)
      expect(Array.from(joined)).toEqual(Array.from(separate))
    })
  }

  it('repeats each corner\'s outer edge into the gap between cells', () => {
    const tiles = buildDisplacementTiles({ width: 200, height: 120, radii: uniformRadii(20) }, DEFAULT_OPTICS)!
    let sheet: RasterMap | null = null
    const set = tileUrls('test|gap', () => tiles, (map, x, y) => {
      if (x !== 'mid' && y !== 'mid') sheet = map
      return x + y
    })
    const cell = tiles.pieces.find((p) => p.x === 'start' && p.y === 'start')!.map
    const n = cell.width
    const px = (m: RasterMap, x: number, y: number) => new Uint32Array(m.data.buffer, m.data.byteOffset)[y * m.width + x]
    const s = sheet as unknown as RasterMap
    expect(s.width).toBe(n * 2 + 2)
    // 왼쪽 위 모서리는 오른쪽 아래 칸 (n + 2, n + 2)에서 시작하고, 바로 왼쪽·위 줄은 자기 첫 열·첫 행이다
    for (let i = 0; i < n; i++) {
      expect(px(s, n + 2, n + 2 + i)).toBe(px(cell, 0, i))
      expect(px(s, n + 1, n + 2 + i)).toBe(px(cell, 0, i))
      expect(px(s, n + 2 + i, n + 1)).toBe(px(cell, i, 0))
    }
    const tl = set.pieces.find((p) => p.x === 'start' && p.y === 'start')!
    expect([tl.shift, tl.sheet]).toEqual([[n + 2, n + 2], n * 2 + 2])
  })
})
