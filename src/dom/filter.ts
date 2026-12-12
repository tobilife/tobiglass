import { span, type Place, type RasterMap, type Tiles } from '../core/map'
import { supportsRefraction } from './support'

const SVG_NS = 'http://www.w3.org/2000/svg'

export type GlassRoot = Document | ShadowRoot

// ── 래스터 → PNG data URL (LRU 캐시, 비동기 인코딩) ─────────────────────────────

const URL_CACHE_LIMIT = 96
const urls = new Map<string, string>()
const pending = new Map<string, Promise<string>>()
let scratch: HTMLCanvasElement | null = null

// 오래 안 쓴 것부터 버린다 (Map은 넣은 순서를 지킨다)
function lru<T>(cache: Map<string, T>, key: string, value: T, limit: number): T {
  cache.delete(key)
  cache.set(key, value)
  if (cache.size > limit) cache.delete(cache.keys().next().value!)
  return value
}
const remember = (key: string, url: string): string => lru(urls, key, url, URL_CACHE_LIMIT)

// 맵의 버퍼를 그대로 쓴다 (복사하지 않는다)
const toImageData = (map: RasterMap): ImageData => new ImageData(map.data as Uint8ClampedArray<ArrayBuffer>, map.width, map.height)

/** 동기 인코딩: 캔버스 toBlob이 없는 환경과 작은 맵에 쓴다. */
function encodeNow(map: RasterMap): string {
  scratch ??= document.createElement('canvas')
  scratch.width = map.width
  scratch.height = map.height
  const ctx = scratch.getContext('2d')
  if (!ctx) return ''
  ctx.putImageData(toImageData(map), 0, 0)
  return scratch.toDataURL('image/png')
}

/** 비동기 인코딩: PNG 압축은 브라우저가 메인 스레드 밖에서 한다. */
async function encodeLater(map: RasterMap): Promise<string> {
  const canvas = new OffscreenCanvas(map.width, map.height)
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  ctx.putImageData(toImageData(map), 0, 0)
  const blob = await canvas.convertToBlob({ type: 'image/png' })
  return new Promise<string>((done, fail) => {
    const reader = new FileReader()
    reader.onload = () => done(String(reader.result))
    reader.onerror = () => fail(reader.error)
    reader.readAsDataURL(blob)
  })
}

/** 이 화소 수 아래는 그 자리에서 인코딩한다: 작은 맵은 기다리는 비용이 더 크다. */
const SYNC_PIXELS = 24_000

/**
 * 맵을 PNG data URL로 만든다. 같은 `key`는 다시 만들지 않는다.
 * 캐시에 있거나 작은 맵이면 문자열을, 큰 맵이면 다 되었을 때 풀리는 Promise를 돌려준다.
 */
export function rasterUrl(key: string, make: () => RasterMap): string | Promise<string> {
  const hit = urls.get(key)
  if (hit !== undefined) return remember(key, hit)
  const waiting = pending.get(key)
  if (waiting) return waiting
  const map = make()
  if (map.width * map.height <= SYNC_PIXELS || typeof OffscreenCanvas !== 'function' || typeof FileReader !== 'function') {
    return remember(key, encodeNow(map))
  }
  const job = encodeLater(map)
    .catch(() => encodeNow(map))
    .then((url) => {
      pending.delete(key)
      return remember(key, url)
    })
  pending.set(key, job)
  return job
}

/**
 * 맵을 압축하지 않은 BMP data URL로 만든다 (아래 줄부터). 캔버스도 PNG 압축도 거치지 않아
 * 작은 조각에서는 PNG보다 훨씬 빠르다. `alpha`가 없으면 24비트 불투명(변위 맵), 있으면 32비트에 알파 채널까지 적는다.
 * 브라우저는 data URL을 받는 자리에서 전부 해석하므로, 24비트로 바이트를 4분의 1 줄이는 것이 곧 시간이다.
 */
export function bmpUrl(map: RasterMap, alpha = false): string {
  const { width: w, height: h, data } = map
  // 알파가 있으면 BITMAPV4HEADER(108)와 BI_BITFIELDS로 채널 마스크를 적는다. 없으면 BITMAPINFOHEADER(40), BI_RGB
  const info = alpha ? 108 : 40
  const offset = 14 + info
  const px = alpha ? 4 : 3
  // 한 줄은 4바이트 배수로 채운다 (24비트일 때만 남는다)
  const stride = (w * px + 3) & ~3
  const size = offset + stride * h
  const bytes = new Uint8Array(size)
  const view = new DataView(bytes.buffer)
  bytes[0] = 66
  bytes[1] = 77
  view.setUint32(2, size, true)
  view.setUint32(10, offset, true)
  view.setUint32(14, info, true)
  view.setInt32(18, w, true)
  view.setInt32(22, h, true)
  view.setUint16(26, 1, true)
  view.setUint16(28, px * 8, true)
  if (alpha) {
    view.setUint32(30, 3, true)
    view.setUint32(54, 0x00ff0000, true)
    view.setUint32(58, 0x0000ff00, true)
    view.setUint32(62, 0x000000ff, true)
    view.setUint32(66, 0xff000000, true)
    // 색 공간: sRGB ('sRGB'를 리틀 엔디언으로)
    view.setUint32(70, 0x73524742, true)
  }
  for (let y = h - 1, row = offset; y >= 0; y--, row += stride) {
    for (let i = y * w * 4, end = i + w * 4, o = row; i < end; i += 4, o += px) {
      bytes[o] = data[i + 2]!
      bytes[o + 1] = data[i + 1]!
      bytes[o + 2] = data[i]!
      if (alpha) bytes[o + 3] = data[i + 3]!
    }
  }
  return `data:image/bmp;base64,${base64(bytes)}`
}

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

// 브라우저 내장(Uint8Array.prototype.toBase64)이 있으면 그것을, 없으면 직접 (문자열 대신 바이트로 쌓아 한 번에 읽는다)
function base64(bytes: Uint8Array): string {
  const own = (bytes as Uint8Array & { toBase64?: () => string }).toBase64
  if (own) return own.call(bytes)
  const n = bytes.length
  const out = new Uint8Array(Math.ceil(n / 3) * 4)
  let o = 0
  for (let i = 0; i < n; i += 3, o += 4) {
    const v = (bytes[i]! << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0)
    out[o] = ABC.charCodeAt(v >> 18)
    out[o + 1] = ABC.charCodeAt((v >> 12) & 63)
    out[o + 2] = i + 1 < n ? ABC.charCodeAt((v >> 6) & 63) : 61
    out[o + 3] = i + 2 < n ? ABC.charCodeAt(v & 63) : 61
  }
  return new TextDecoder().decode(out)
}

/**
 * 빛 맵 조각 하나를 CSS 배경 이미지로: 띠(한 줄짜리)는 화소마다 멈춤점을 둔 선형 그라디언트로 그대로 옮기고
 * (늘인 그림과 같은 보간이다, 인코딩이 없다), 모서리는 Chromium에서 알파 BMP, 그 밖에는 PNG로. 만들 수 없으면 ''.
 */
export function cssImage(map: RasterMap, x: Place, y: Place, resolution: number): string {
  const across = x === 'mid' ? map.height : y === 'mid' ? map.width : 0
  if (!across) {
    // Chromium은 BMP의 알파 마스크를 따른다: 캔버스·PNG 압축 없이 바로 쓴다. 다만 알파가 전부 0인 그림은
    // 불투명으로 읽으므로(옛 BMP 호환) 그런 모서리는 그림을 두지 않는다. 다른 엔진은 PNG로
    if (supportsRefraction()) return map.data.some((v, i) => (i & 3) === 3 && v > 0) ? `url("${bmpUrl(map, true)}")` : 'none'
    const url = encodeNow(map)
    return url && `url("${url}")`
  }
  const stops: string[] = []
  for (let i = 0; i < across; i++) stops.push(`rgb(255 255 255/${round3(map.data[i * 4 + 3]! / 255)}) ${round3((i + 0.5) / resolution)}px`)
  return `linear-gradient(${x === 'mid' ? 'to bottom' : 'to right'},${stops.join()})`
}

const round3 = (v: number): number => Math.round(v * 1000) / 1000

/** 만든 조각 맵 한 벌: `href`는 data URL(필터) 또는 CSS 이미지(빛 맵). */
export interface TileUrls {
  /** 모서리 조각의 길이 (CSS px). */
  size: number
  pieces: { href: string; x: Place; y: Place }[]
}

const TILE_CACHE_LIMIT = 64
const tileSets = new Map<string, TileUrls>()

/**
 * 조각 맵 한 벌을 `encode`로 만든다 (언제나 그 자리에서: 조각은 작다). 같은 `key`는 다시 만들지 않는다.
 * 조각은 도형의 크기와 상관없으므로 크기가 바뀌는 동안에도 캐시에서 나온다.
 */
export function tileUrls(key: string, make: () => Tiles, encode: (map: RasterMap, x: Place, y: Place, resolution: number) => string): TileUrls {
  let set = tileSets.get(key)
  if (!set) {
    const tiles = make()
    set = { size: tiles.size, pieces: tiles.pieces.map(({ map, x, y }) => ({ href: encode(map, x, y, tiles.resolution), x, y })) }
  }
  return lru(tileSets, key, set, TILE_CACHE_LIMIT)
}

// ── 루트(문서 또는 섀도 루트)마다 하나의 <svg>에 필터를 모은다 ───────────────────

export interface FilterSpec {
  /** 같은 key는 한 필터를 나눠 쓴다. */
  key: string
  width: number
  height: number
  /** 변위 맵 PNG (도형 크기 그대로). `tiles`가 있으면 쓰지 않는다. */
  href: string
  /** 조각 변위 맵: 모서리는 `size` CSS px, 띠는 늘인다, 가운데는 중립. */
  tiles?: TileUrls
  /** feDisplacementMap scale (CSS px). */
  scale: number
  /** 색 분산: 빨강과 파랑 채널의 굴절을 ±이 비율만큼 달리한다. 0이면 한 번만 굴절한다. */
  dispersion: number
  /** 기기 화소 / CSS px (`devicePixelRatio`). 띠의 경계를 기기 화소에 맞춘다. 없으면 1. */
  pixel?: number
}

/**
 * 띠 폭: `from` 이상의 정수 CSS px 가운데 `edge(폭)`이 기기 화소 경계에 정확히 떨어지는 가장 작은 값. 없으면 0.
 * Chromium은 잘린 영역을 기기 화소 바깥쪽으로 넓혀 그리므로, 경계가 화소 사이에 걸리면 이웃 영역과 한 줄이 겹쳐 두 번 그려진다
 * (배경이 반투명하면 선이 보인다). 정수 CSS px라 float32로 옮겨도 값이 그대로다.
 */
export function bandWidth(from: number, pixel: number, edge: (k: number) => number): number {
  for (let k = Math.ceil(from); k <= from + 8; k++) if (Number.isInteger(edge(k) * pixel)) return k
  return 0
}

interface Entry {
  id: string
  node: SVGFilterElement
  count: number
}

interface Registry {
  svg: SVGSVGElement
  entries: Map<string, Entry>
  /** 참조가 0이 된 key. 오래된 것부터 지운다 (크기가 움직이는 동안 만들었다 지웠다 하지 않도록). */
  idle: string[]
}

const IDLE_LIMIT = 24
const registries = new WeakMap<GlassRoot, Registry>()
let serial = 0

const el = <K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] => {
  const node = document.createElementNS(SVG_NS, name)
  for (const key in attrs) node.setAttribute(key, String(attrs[key]))
  return node
}

function registryOf(root: GlassRoot): Registry {
  let registry = registries.get(root)
  if (registry && registry.svg.isConnected) return registry
  const svg = el('svg', { width: 0, height: 0, 'aria-hidden': 'true', focusable: 'false', 'data-tobiglass-defs': '' })
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none'
  const parent = root instanceof Document ? (root.body ?? root.documentElement) : root
  parent.appendChild(svg)
  registry = { svg, entries: new Map(), idle: [] }
  registries.set(root, registry)
  return registry
}

interface Rect {
  x: number
  y: number
  width: number
  height: number
}

function buildFilter(id: string, spec: FilterSpec): SVGFilterElement {
  const { width, height, scale } = spec
  const filter = el('filter', {
    id,
    x: 0,
    y: 0,
    width,
    height,
    filterUnits: 'userSpaceOnUse',
    primitiveUnits: 'userSpaceOnUse',
    // 맵 값은 선형 변환 없이 그대로 읽혀야 한다
    'color-interpolation-filters': 'sRGB',
  })
  const image = (href: string, x: number, y: number, w: number, h: number, result: string) => {
    const node = el('feImage', { x, y, width: w, height: h, preserveAspectRatio: 'none', result })
    // href 하나만: xlink:href까지 쓰면 같은 data URL을 한 번 더 해석한다 (굴절 필터는 Chromium에서만 쓰고, Chromium은 SVG2 href를 읽는다)
    node.setAttribute('href', href)
    filter.appendChild(node)
  }
  // 변위 하나 (색 분산이면 채널마다 하나씩 셋을 섞는다). `region`이 있으면 그 안에서만 계산한다
  const refract = (map: string, name: string, region?: Rect) => {
    const at: Record<string, number> = region ? { x: region.x, y: region.y, width: region.width, height: region.height } : {}
    const node = (tag: 'feDisplacementMap' | 'feColorMatrix' | 'feBlend', attrs: Record<string, string | number>) => {
      const n = el(tag, { ...attrs, ...at })
      filter.appendChild(n)
      return n
    }
    const displace = (s: number, result: string) =>
      node('feDisplacementMap', { in: 'SourceGraphic', in2: map, scale: s, xChannelSelector: 'R', yChannelSelector: 'G', result })
    if (spec.dispersion <= 0) return void displace(scale, name)
    // 채널마다 굴절량을 달리해 가장자리에 무지개 번짐을 만든다
    const channel = (s: number, row: number, channelName: string) => {
      displace(s, `${channelName}0`)
      const values = [0, 1, 2].map((r) => (r === row ? ['1 0 0 0 0', '0 1 0 0 0', '0 0 1 0 0'][r] : '0 0 0 0 0')).join(' ')
      node('feColorMatrix', { in: `${channelName}0`, type: 'matrix', values: `${values} 0 0 0 1 0`, result: channelName })
    }
    channel(scale * (1 + spec.dispersion), 0, `${name}r`)
    channel(scale, 1, `${name}g`)
    channel(scale * (1 - spec.dispersion), 2, `${name}b`)
    node('feBlend', { in: `${name}r`, in2: `${name}g`, mode: 'screen', result: `${name}rg` })
    node('feBlend', { in: `${name}rg`, in2: `${name}b`, mode: 'screen', result: name })
  }
  if (spec.tiles) {
    // 가운데는 중립(변위 0) 바탕, 그 위에 띠, 그 위에 모서리. 띠는 모서리 밑으로 1px 들어가 이음매를 덮는다
    // (모서리의 맨 안쪽 줄은 띠와 같은 값이다). 맵은 늘 불투명하다: 배율이 1.25, 1.5처럼 조각 끝이 화소 사이에 걸려도 이음매가 없다
    const { size: c, pieces } = spec.tiles
    filter.appendChild(el('feFlood', { 'flood-color': 'rgb(128,128,128)', 'flood-opacity': 1, result: 'flat' }))
    const merge = el('feMerge', { result: 'map' })
    merge.appendChild(el('feMergeNode', { in: 'flat' }))
    // 조각은 띠가 먼저 온다: 모서리가 위에 놓인다
    pieces.forEach((piece, i) => {
      const [x, w] = span(piece.x, width, c)
      const [y, h] = span(piece.y, height, c)
      image(piece.href, x, y, w, h, `t${i}`)
      merge.appendChild(el('feMergeNode', { in: `t${i}` }))
    })
    filter.appendChild(merge)
    // 가운데가 면의 절반 이상이면 가장자리 네 띠에서만 굽히고, 가운데는 바탕을 그대로 옮긴다 (변위가 0인 곳).
    // 필터는 배경이 움직이거나 스크롤할 때 프레임마다 다시 돈다: 넓은 면일수록 굽히는 화소가 크게 준다.
    // 띠마다 단계가 따로 돌므로 가운데가 작은 면(버튼, 작은 카드)은 단계 수가 더 들어 한 번에 굽힌다.
    // 네 띠와 가운데는 겹치지 않으므로 화소마다 한 번만 그린다 (경계를 기기 화소에 맞출 수 없는 배율이나 크기면 한 번에 굽힌다). 띠의 바깥쪽은 필터 영역 밖까지 늘린다 (영역이 어차피 자른다):
    // 가장자리 화소가 잘린 띠의 끝에 걸리지 않는다
    const pixel = spec.pixel ?? 1
    // 위·왼쪽, 아래, 오른쪽 띠의 폭 (가운데와 만나는 선이 기기 화소에 떨어지게)
    const near = bandWidth(c, pixel, (k) => k)
    const bottom = bandWidth(c, pixel, (k) => height - k)
    const right = bandWidth(c, pixel, (k) => width - k)
    const inner = { w: width - near - right, h: height - near - bottom }
    if (near && bottom && right && inner.w >= 1 && inner.h >= 1 && inner.w * inner.h >= 0.5 * width * height) {
      const bands: Rect[] = [
        { x: -near, y: -near, width: width + 2 * near, height: 2 * near },
        { x: -near, y: height - bottom, width: width + 2 * near, height: 2 * bottom },
        { x: -near, y: near, width: 2 * near, height: inner.h },
        { x: width - right, y: near, width: 2 * right, height: inner.h },
      ]
      filter.appendChild(el('feOffset', { in: 'SourceGraphic', dx: 0, dy: 0, x: near, y: near, width: inner.w, height: inner.h, result: 'centre' }))
      const out = el('feMerge', {})
      out.appendChild(el('feMergeNode', { in: 'centre' }))
      bands.forEach((band, i) => {
        refract('map', `band${i}`, band)
        out.appendChild(el('feMergeNode', { in: `band${i}` }))
      })
      filter.appendChild(out)
      return filter
    }
    refract('map', 'out')
    return filter
  }
  image(spec.href, 0, 0, width, height, 'map')
  refract('map', 'out')
  return filter
}

export interface FilterLease {
  id: string
  release(): void
}

/** 필터를 빌린다. 다 쓰면 `release()`. */
export function acquireFilter(root: GlassRoot, spec: FilterSpec): FilterLease {
  const registry = registryOf(root)
  let entry = registry.entries.get(spec.key)
  if (!entry) {
    const id = `tobiglass-${(++serial).toString(36)}`
    const node = buildFilter(id, spec)
    registry.svg.appendChild(node)
    entry = { id, node, count: 0 }
    registry.entries.set(spec.key, entry)
  }
  if (entry.count === 0) {
    const at = registry.idle.indexOf(spec.key)
    if (at >= 0) registry.idle.splice(at, 1)
  }
  entry.count++
  const held = entry
  let released = false
  return {
    id: held.id,
    release() {
      if (released) return
      released = true
      held.count--
      if (held.count > 0) return
      registry.idle.push(spec.key)
      while (registry.idle.length > IDLE_LIMIT) {
        const key = registry.idle.shift()
        if (key === undefined) break
        const old = registry.entries.get(key)
        if (old && old.count === 0) {
          old.node.remove()
          registry.entries.delete(key)
        }
      }
    },
  }
}

// ── 기본 스타일 ────────────────────────────────────────────────────────────────

const CSS_TEXT = `
@layer base{[data-tobiglass]{
  background-color:var(--glass-tint,rgb(255 255 255/.1));
  background-image:var(--tobiglass-specular,none);
  background-size:var(--tobiglass-specular-size,100% 100%);
  background-position:var(--tobiglass-specular-position,0 0);
  background-repeat:no-repeat;
  background-origin:border-box;
  box-shadow:var(--glass-shadow,0 1px 2px rgb(0 0 0/.1),0 12px 32px -10px rgb(0 0 0/.3));
}}
@media (prefers-reduced-transparency:reduce),(forced-colors:active){[data-tobiglass-canvas]{display:none!important}}
@media (prefers-reduced-transparency:reduce){
  [data-tobiglass]{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;background-color:var(--glass-solid,Canvas)!important;color:var(--glass-solid-text,CanvasText)}
}
@media (forced-colors:active){
  [data-tobiglass]{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;background:Canvas!important;border:1px solid CanvasText;forced-color-adjust:auto}
}
`

const styled = new WeakSet<GlassRoot>()
let sheet: CSSStyleSheet | null | undefined

/**
 * 루트에 기본 스타일을 한 번 넣는다. `@layer base` 안이라 레이어 없는 사용자 CSS와
 * Tailwind 의 utilities 레이어(bg-*, shadow-*)가 항상 이긴다. 선택자는 preflight 의 `button` 보다 강하다.
 */
export function ensureStyles(root: GlassRoot): void {
  if (styled.has(root)) return
  styled.add(root)
  if (sheet === undefined) {
    try {
      sheet = new CSSStyleSheet()
      sheet.replaceSync(CSS_TEXT)
    } catch {
      sheet = null
    }
  }
  if (sheet && 'adoptedStyleSheets' in root) {
    root.adoptedStyleSheets = [sheet, ...root.adoptedStyleSheets]
    return
  }
  const style = document.createElement('style')
  style.textContent = CSS_TEXT
  ;(root instanceof Document ? root.head : root).appendChild(style)
}
