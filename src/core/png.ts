/**
 * 작은 PNG 인코더: 고정 허프만 deflate와 같은 바이트 반복 찾기(LZ77)만 쓴다. 캔버스·비동기 없이 그 자리에서 만든다.
 * 맵 조각은 대부분 같은 값(중립 회색, 투명)이 이어지므로 이것만으로 BMP의 몇 분의 일로 준다.
 * 브라우저는 data URL을 받는 자리(메인 스레드)에서 base64를 전부 풀고, 압축을 푸는 그림 해석은 나중에 다른 스레드에서 한다.
 * 그래서 글자 수를 줄이는 것이 메인 스레드 시간을 줄인다.
 */

let crcTable: Uint32Array | null = null

function crc32(bytes: Uint8Array, start: number, end: number): number {
  if (!crcTable) {
    crcTable = new Uint32Array(256)
    for (let n = 0; n < 256; n++) {
      let c = n
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
      crcTable[n] = c >>> 0
    }
  }
  let c = 0xffffffff
  for (let i = start; i < end; i++) c = crcTable[(c ^ bytes[i]!) & 0xff]! ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

/** 비트를 낮은 자리부터 쌓는 출력 (deflate 순서). */
class Bits {
  out: Uint8Array
  pos = 0
  private acc = 0
  private n = 0
  constructor(capacity: number) {
    this.out = new Uint8Array(capacity)
  }
  /** 값의 낮은 `count`비트를 낮은 자리부터 쓴다. */
  put(value: number, count: number): void {
    this.acc |= value << this.n
    this.n += count
    while (this.n >= 8) {
      this.out[this.pos++] = this.acc & 0xff
      this.acc >>>= 8
      this.n -= 8
    }
  }
  flush(): void {
    if (this.n > 0) this.out[this.pos++] = this.acc & 0xff
    this.acc = 0
    this.n = 0
  }
}

/** 허프만 부호는 높은 자리부터 쓴다: 뒤집어 둔다. */
const reverse = (value: number, count: number): number => {
  let r = 0
  for (let i = 0; i < count; i++) r |= ((value >> i) & 1) << (count - 1 - i)
  return r
}

// 고정 허프만 부호 (RFC 1951 3.2.6): 기호 0–287의 뒤집은 부호와 길이, 거리 부호 0–29
let litCode: Uint16Array | null = null
let litLen: Uint8Array | null = null
let distCode: Uint8Array | null = null
function tables(): void {
  litCode = new Uint16Array(288)
  litLen = new Uint8Array(288)
  for (let v = 0; v < 288; v++) {
    const [base, len] = v < 144 ? [0x30 + v, 8] : v < 256 ? [0x190 + v - 144, 9] : v < 280 ? [v - 256, 7] : [0xc0 + v - 280, 8]
    litCode[v] = reverse(base, len)
    litLen[v] = len
  }
  distCode = new Uint8Array(30)
  for (let d = 0; d < 30; d++) distCode[d] = reverse(d, 5)
}

const literal = (bits: Bits, v: number): void => bits.put(litCode![v]!, litLen![v]!)

const LEN_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258]
const LEN_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0]
const DIST_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577]
const DIST_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13]

function match(bits: Bits, length: number, distance: number): void {
  let i = LEN_BASE.length - 1
  while (LEN_BASE[i]! > length) i--
  literal(bits, 257 + i)
  bits.put(length - LEN_BASE[i]!, LEN_EXTRA[i]!)
  let d = DIST_BASE.length - 1
  while (DIST_BASE[d]! > distance) d--
  bits.put(distCode![d]!, 5)
  bits.put(distance - DIST_BASE[d]!, DIST_EXTRA[d]!)
}

const HASH_BITS = 13
const WINDOW = 32768

/** zlib 스트림 (deflate 한 블록, 고정 허프만). 같은 세 바이트를 해시로 찾아 가장 최근 자리와만 비교한다. */
export function zlib(data: Uint8Array): Uint8Array {
  if (!litCode) tables()
  // 최악은 리터럴 전부 9비트: 넉넉히 잡는다
  const bits = new Bits(Math.ceil(data.length * 1.13) + 16)
  bits.put(0x78, 8)
  bits.put(0x01, 8)
  // 마지막 블록, 고정 허프만
  bits.put(1, 1)
  bits.put(1, 2)
  const head = new Int32Array(1 << HASH_BITS).fill(-1)
  const n = data.length
  const hash = (i: number) => ((data[i]! << 10) ^ (data[i + 1]! << 5) ^ data[i + 2]!) & ((1 << HASH_BITS) - 1)
  let i = 0
  while (i < n) {
    let len = 0
    let dist = 0
    if (i + 2 < n) {
      const h = hash(i)
      const j = head[h]!
      head[h] = i
      if (j >= 0 && i - j <= WINDOW) {
        const max = Math.min(258, n - i)
        while (len < max && data[j + len] === data[i + len]) len++
        dist = i - j
      }
    }
    if (len >= 3) {
      match(bits, len, dist)
      // 건너뛴 자리도 해시에 넣어 다음 반복을 찾게 한다
      for (let k = i + 1, end = Math.min(i + len, n - 2); k < end; k++) head[hash(k)] = k
      i += len
    } else {
      literal(bits, data[i]!)
      i++
    }
  }
  literal(bits, 256)
  bits.flush()
  // Adler-32 (빅 엔디언)
  // 5552바이트마다 한 번만 나머지를 구해도 넘치지 않는다 (zlib과 같은 방법)
  let a = 1
  let b = 0
  for (let k = 0; k < n; ) {
    for (const end = Math.min(k + 5552, n); k < end; k++) {
      a += data[k]!
      b += a
    }
    a %= 65521
    b %= 65521
  }
  const out = bits.out
  let p = bits.pos
  out[p++] = b >>> 8
  out[p++] = b & 0xff
  out[p++] = a >>> 8
  out[p++] = a & 0xff
  return out.subarray(0, p)
}

/**
 * RGBA 맵을 PNG 바이트로. `channels` 3이면 RGB(불투명), 2면 회색+알파(회색은 R 값), 4면 RGBA.
 * 줄마다 거르개 0(그대로)을 쓴다: 이어지는 같은 값은 LZ77이 줄여 준다.
 */
export function png(data: Uint8ClampedArray, width: number, height: number, channels: 2 | 3 | 4): Uint8Array {
  const row = width * channels + 1
  const raw = new Uint8Array(row * height)
  for (let y = 0, o = 0, i = 0; y < height; y++) {
    raw[o++] = 0
    for (let x = 0; x < width; x++, i += 4) {
      if (channels === 2) {
        raw[o++] = data[i]!
        raw[o++] = data[i + 3]!
      } else {
        raw[o++] = data[i]!
        raw[o++] = data[i + 1]!
        raw[o++] = data[i + 2]!
        if (channels === 4) raw[o++] = data[i + 3]!
      }
    }
  }
  const z = zlib(raw)
  const out = new Uint8Array(8 + 25 + 12 + z.length + 12)
  const view = new DataView(out.buffer)
  out.set([137, 80, 78, 71, 13, 10, 26, 10])
  let p = 8
  const chunk = (type: string, body: (at: number) => number) => {
    const start = p
    p += 4
    for (let k = 0; k < 4; k++) out[p++] = type.charCodeAt(k)
    const length = body(p)
    view.setUint32(start, length)
    p += length
    view.setUint32(p, crc32(out, start + 4, p))
    p += 4
  }
  chunk('IHDR', (at) => {
    view.setUint32(at, width)
    view.setUint32(at + 4, height)
    // 8비트, 색 형식 (2 RGB, 4 회색+알파, 6 RGBA), 압축·거르개·인터레이스 0
    out.set([8, channels === 2 ? 4 : channels === 3 ? 2 : 6, 0, 0, 0], at + 8)
    return 13
  })
  chunk('IDAT', (at) => {
    out.set(z, at)
    return z.length
  })
  chunk('IEND', () => 0)
  return out
}
