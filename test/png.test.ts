import { crc32, inflate } from './helpers/zlib.mjs'

import { describe, expect, it } from 'vitest'

import { png, zlib } from '../src/core/png'

// PNG를 조각으로 나눠 CRC를 확인하고 IDAT를 풀어 날 줄 데이터를 돌려준다
function read(bytes: Uint8Array) {
  expect(Array.from(bytes.subarray(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10])
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length)
  const chunks: { type: string; body: Uint8Array }[] = []
  for (let p = 8; p < bytes.length; ) {
    const length = view.getUint32(p)
    const type = String.fromCharCode(...bytes.subarray(p + 4, p + 8))
    const body = bytes.subarray(p + 8, p + 8 + length)
    expect(view.getUint32(p + 8 + length)).toBe(crc32(bytes.subarray(p + 4, p + 8 + length)))
    chunks.push({ type, body })
    p += 12 + length
  }
  expect(chunks.map((c) => c.type)).toEqual(['IHDR', 'IDAT', 'IEND'])
  const ihdr = new DataView(chunks[0]!.body.buffer, chunks[0]!.body.byteOffset, 13)
  return { width: ihdr.getUint32(0), height: ihdr.getUint32(4), depth: chunks[0]!.body[8], color: chunks[0]!.body[9], raw: inflate(chunks[1]!.body) }
}

describe('zlib', () => {
  it('round-trips runs, repeats and noise through a standard inflater', () => {
    const cases = [
      new Uint8Array(0),
      new Uint8Array([7]),
      new Uint8Array(5000).fill(128),
      Uint8Array.from({ length: 4000 }, (_, i) => [128, 128, 128, 255][i % 4]!),
      Uint8Array.from({ length: 3000 }, (_, i) => (i * 2654435761) >>> 24),
      Uint8Array.from({ length: 70000 }, (_, i) => (i % 700 < 300 ? 0 : (i * 31) & 255)),
    ]
    for (const data of cases) expect(inflate(zlib(data))).toEqual(data)
  })

  it('shrinks a neutral map to a small fraction', () => {
    const data = new Uint8Array(41 * 41 * 3).fill(128)
    expect(zlib(data).length).toBeLessThan(data.length / 20)
  })
})

describe('png', () => {
  const map = (w: number, h: number) => {
    const data = new Uint8ClampedArray(w * h * 4)
    for (let i = 0; i < w * h; i++) data.set([(i * 7) & 255, (i * 13) & 255, 128, (i * 3) & 255], i * 4)
    return data
  }

  it('writes RGB rows with filter 0', () => {
    const data = map(5, 3)
    const { width, height, depth, color, raw } = read(png(data, 5, 3, 3))
    expect([width, height, depth, color]).toEqual([5, 3, 8, 2])
    expect(raw.length).toBe(3 * (1 + 5 * 3))
    expect(raw[0]).toBe(0)
    expect(Array.from(raw.subarray(1, 4))).toEqual([0, 0, 128])
    // 두 번째 줄 첫 화소 (i = 5)
    expect(Array.from(raw.subarray(17, 20))).toEqual([35, 65, 128])
  })

  it('writes grey and alpha from red and alpha', () => {
    const data = map(4, 2)
    const { color, raw } = read(png(data, 4, 2, 2))
    expect(color).toBe(4)
    expect(Array.from(raw.subarray(0, 9))).toEqual([0, 0, 0, 7, 3, 14, 6, 21, 9])
  })

  it('writes RGBA', () => {
    const { color, raw } = read(png(map(2, 1), 2, 1, 4))
    expect(color).toBe(6)
    expect(Array.from(raw)).toEqual([0, 0, 0, 128, 0, 7, 13, 128, 3])
  })
})
