import { span, type Place, type RasterMap, type Tiles } from '../core/map'
import { png } from '../core/png'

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
 * 맵을 PNG data URL로 만든다 (src/core/png: 캔버스 없이 그 자리에서). `channels` 3이면 불투명 RGB(변위 맵),
 * 2면 회색+알파(흰 빛 맵: 회색은 R 값). 브라우저는 data URL을 받는 자리에서 메인 스레드로 base64를 전부 읽고,
 * 압축 풀기는 그림을 그릴 때 다른 스레드에서 한다. 조각은 대부분 같은 값이 이어져 BMP보다 몇 배 짧다.
 */
export const pngUrl = (map: RasterMap, channels: 2 | 3): string => `data:image/png;base64,${base64(png(map.data, map.width, map.height, channels))}`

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
 * (늘인 그림과 같은 보간이다, 인코딩이 없다), 모서리는 회색+알파 PNG로.
 */
export function cssImage(map: RasterMap, x: Place, y: Place, resolution: number): string {
  const across = x === 'mid' ? map.height : y === 'mid' ? map.width : 0
  // 모서리는 회색+알파 PNG (모든 엔진, 캔버스 없이). 다 투명한 모서리는 그림을 두지 않는다
  if (!across) return map.data.some((v, i) => (i & 3) === 3 && v > 0) ? `url("${pngUrl(map, 2)}")` : 'none'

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
  if (spec.tiles) {
    // 가운데는 중립(변위 0) 바탕, 그 위에 띠, 그 위에 모서리. 띠는 모서리 밑으로 1px 들어가 이음매를 덮는다
    // (모서리의 맨 안쪽 줄은 띠와 같은 값이다)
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
  } else image(spec.href, 0, 0, width, height, 'map')
  const displace = (s: number, result?: string) => {
    const node = el('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', scale: s, xChannelSelector: 'R', yChannelSelector: 'G' })
    if (result) node.setAttribute('result', result)
    return node
  }
  if (spec.dispersion <= 0) {
    filter.appendChild(displace(scale))
    return filter
  }
  // 채널마다 굴절량을 달리해 가장자리에 무지개 번짐을 만든다
  const channel = (s: number, row: number, name: string) => {
    filter.appendChild(displace(s, `${name}0`))
    const values = [0, 1, 2].map((r) => (r === row ? ['1 0 0 0 0', '0 1 0 0 0', '0 0 1 0 0'][r] : '0 0 0 0 0')).join(' ')
    const matrix = el('feColorMatrix', { in: `${name}0`, type: 'matrix', values: `${values} 0 0 0 1 0`, result: name })
    filter.appendChild(matrix)
  }
  channel(scale * (1 + spec.dispersion), 0, 'r')
  channel(scale, 1, 'g')
  channel(scale * (1 - spec.dispersion), 2, 'b')
  filter.appendChild(el('feBlend', { in: 'r', in2: 'g', mode: 'screen', result: 'rg' }))
  filter.appendChild(el('feBlend', { in: 'rg', in2: 'b', mode: 'screen' }))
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
