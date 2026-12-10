import { buildDisplacementMap, buildSpecularMap } from '../core/map'
import { clamp, fitRadii, type Radii, type Shape } from '../core/math'
import { displacementCurve, type Profile } from '../core/optics'
import { acquireFilter, ensureStyles, rasterUrl, type FilterLease, type GlassRoot } from './filter'
import { supportsBackdropFilter, supportsRefraction } from './support'

/**
 * - `auto`: 엔진이 지원하면 굴절, 아니면 frost.
 * - `refract`: 지원 여부와 무관하게 굴절 필터를 건다.
 * - `frost`: 굴절 없이 흐림 + 채도 + 테두리 빛.
 * - `off`: 유리를 걷어 낸다.
 */
export type GlassMode = 'auto' | 'refract' | 'frost' | 'off'

export interface GlassOptions {
  mode: GlassMode
  /** 굴절 테두리 폭 (px). */
  bevel: number
  /** 유리 두께 (px). */
  depth: number
  /** 굴절률. */
  ior: number
  profile: Profile
  /** 뒤 배경 흐림 (px). */
  blur: number
  /** 뒤 배경 채도 배수. */
  saturate: number
  /** 뒤 배경 밝기 배수. */
  brightness: number
  /** 색 분산 (0–0.5). */
  dispersion: number
  /** 테두리 빛 세기 (0–1). */
  specular: number
  /** 빛이 오는 방향 (도, 0 = 위, 시계 방향). */
  light: number
  /** frost로 떨어졌을 때 최소 흐림 (px): 굴절이 없으면 맑은 유리는 그냥 투명해 보이므로. */
  fallbackBlur: number
}

export const DEFAULT_GLASS: GlassOptions = {
  mode: 'auto',
  bevel: 16,
  depth: 24,
  ior: 1.5,
  profile: 'convex',
  blur: 0.5,
  saturate: 1.4,
  brightness: 1.03,
  dispersion: 0,
  specular: 0.6,
  light: 315,
  fallbackBlur: 10,
}

export interface GlassHandle {
  readonly element: HTMLElement
  /** 지금 그리고 있는 방식. */
  readonly mode: 'refract' | 'frost' | 'off'
  /** 옵션을 바꾸고 다시 그린다. */
  update(options?: Partial<GlassOptions>): void
  /** CSS(크기, 반경, `--glass-*`)를 다시 읽고 그린다. */
  refresh(): void
  /** 유리를 걷어 내고 원래 스타일로 돌린다. */
  destroy(): void
}

/** 변위 맵 최대 화소 수. 넘으면 해상도를 낮춘다 (맵은 매끄러워서 늘려도 티가 나지 않는다). */
const MAP_BUDGET = 360_000
/** 테두리 빛 맵 최대 화소 수. */
const SPECULAR_BUDGET = 1_400_000

const NUMERIC: readonly (keyof GlassOptions)[] = ['bevel', 'depth', 'ior', 'blur', 'saturate', 'brightness', 'dispersion', 'specular', 'light']
const PROFILES: readonly Profile[] = ['convex', 'circle', 'lip']
const MODES: readonly GlassMode[] = ['auto', 'refract', 'frost', 'off']

const round = (v: number, digits = 2) => {
  const f = 10 ** digits
  return Math.round(v * f) / f
}

/** `--glass-*` 사용자 속성에서 옵션을 읽는다. 없거나 잘못된 값은 건너뛴다. */
function readCss(style: CSSStyleDeclaration): Partial<GlassOptions> {
  const out: Partial<GlassOptions> = {}
  for (const key of NUMERIC) {
    const raw = style.getPropertyValue(`--glass-${key}`).trim()
    if (!raw) continue
    const value = parseFloat(raw)
    if (Number.isFinite(value)) (out as Record<string, number>)[key] = value
  }
  const profile = style.getPropertyValue('--glass-profile').trim() as Profile
  if (PROFILES.includes(profile)) out.profile = profile
  const mode = style.getPropertyValue('--glass-mode').trim() as GlassMode
  if (MODES.includes(mode)) out.mode = mode
  return out
}

function sanitize(o: GlassOptions): GlassOptions {
  return {
    mode: MODES.includes(o.mode) ? o.mode : 'auto',
    profile: PROFILES.includes(o.profile) ? o.profile : 'convex',
    bevel: clamp(o.bevel, 0, 400),
    depth: clamp(o.depth, 0, 400),
    ior: clamp(o.ior, 1, 4),
    blur: clamp(o.blur, 0, 100),
    saturate: clamp(o.saturate, 0, 4),
    brightness: clamp(o.brightness, 0, 4),
    dispersion: clamp(o.dispersion, 0, 0.5),
    specular: clamp(o.specular, 0, 1),
    light: ((o.light % 360) + 360) % 360,
    fallbackBlur: clamp(o.fallbackBlur, 0, 100),
  }
}

const cornerOf = (value: string, width: number, height: number): number => {
  // "12px" 또는 "50%" 또는 "12px 8px"(타원): 첫 값만 쓴다
  const first = value.trim().split(/\s+/)[0] ?? '0'
  const n = parseFloat(first)
  if (!Number.isFinite(n)) return 0
  return first.endsWith('%') ? (Math.min(width, height) * n) / 100 : n
}

function radiiOf(style: CSSStyleDeclaration, width: number, height: number): Radii {
  return fitRadii(width, height, [
    cornerOf(style.borderTopLeftRadius, width, height),
    cornerOf(style.borderTopRightRadius, width, height),
    cornerOf(style.borderBottomRightRadius, width, height),
    cornerOf(style.borderBottomLeftRadius, width, height),
  ])
}

class Glass implements GlassHandle {
  readonly element: HTMLElement
  mode: 'refract' | 'frost' | 'off' = 'off'
  private options: Partial<GlassOptions>
  private lease: FilterLease | null = null
  private root: GlassRoot | null = null
  private key = ''
  private queued = false
  private dead = false
  private saved: { backdrop: string; webkit: string; hadAttr: boolean }

  constructor(element: HTMLElement, options: Partial<GlassOptions>) {
    this.element = element
    this.options = { ...options }
    const s = element.style
    this.saved = {
      backdrop: s.getPropertyValue('backdrop-filter'),
      webkit: s.getPropertyValue('-webkit-backdrop-filter'),
      hadAttr: element.hasAttribute('data-tobiglass'),
    }
    observer()?.observe(element, { box: 'border-box' })
    this.render()
  }

  update(options?: Partial<GlassOptions>): void {
    if (options) this.options = { ...this.options, ...options }
    this.refresh()
  }

  refresh(): void {
    if (this.dead || this.queued) return
    this.queued = true
    // 한 프레임에 여러 번 불려도 한 번만 그린다
    queueMicrotask(() => {
      this.queued = false
      if (!this.dead) this.render()
    })
  }

  private clear(): void {
    this.lease?.release()
    this.lease = null
    this.key = ''
    const s = this.element.style
    s.removeProperty('--tobiglass-specular')
    if (this.saved.backdrop) s.setProperty('backdrop-filter', this.saved.backdrop)
    else s.removeProperty('backdrop-filter')
    if (this.saved.webkit) s.setProperty('-webkit-backdrop-filter', this.saved.webkit)
    else s.removeProperty('-webkit-backdrop-filter')
    if (!this.saved.hadAttr) this.element.removeAttribute('data-tobiglass')
    this.mode = 'off'
  }

  private render(): void {
    const element = this.element
    if (!element.isConnected) return
    const width = element.offsetWidth
    const height = element.offsetHeight
    const style = getComputedStyle(element)
    const o = sanitize({ ...DEFAULT_GLASS, ...readCss(style), ...this.options })
    if (o.mode === 'off' || width < 1 || height < 1) {
      if (this.mode !== 'off') this.clear()
      return
    }
    const refract = o.mode === 'refract' || (o.mode === 'auto' && supportsRefraction())
    const shape: Shape = { width, height, radii: radiiOf(style, width, height) }
    const shapeKey = `${width}x${height}:${shape.radii.map((r) => round(r, 1)).join(',')}`
    const opticsKey = `${round(o.bevel)}:${round(o.depth)}:${round(o.ior, 3)}:${o.profile}`
    const key = [refract ? 'r' : 'f', shapeKey, opticsKey, o.blur, o.saturate, o.brightness, o.dispersion, o.specular, o.light, o.fallbackBlur].join('|')
    const root = element.getRootNode() as GlassRoot
    if (key === this.key && root === this.root) return
    this.key = key

    if (root !== this.root) {
      // 다른 루트로 옮겨졌다: 필터는 url(#id)를 같은 트리에서만 찾는다
      this.lease?.release()
      this.lease = null
      this.root = root
    }
    ensureStyles(root)

    // 테두리 빛: 모든 엔진에서 같다
    const s = element.style
    if (o.specular > 0) {
      // 선이 또렷하도록 기기 화소에 맞추되, 큰 면에서는 예산 안으로 낮춘다
      const dpr = clamp(Math.ceil(typeof devicePixelRatio === 'number' ? devicePixelRatio : 1), 1, 2)
      const res = round(Math.min(dpr, Math.sqrt(SPECULAR_BUDGET / (width * height))), 2)
      const url = rasterUrl(`s|${shapeKey}|${o.specular}|${o.light}|${res}`, () =>
        buildSpecularMap(shape, { angle: o.light, intensity: o.specular, width: 1.5 }, res),
      )
      s.setProperty('--tobiglass-specular', url ? `url("${url}")` : 'none')
    } else s.removeProperty('--tobiglass-specular')

    const tail = `saturate(${o.saturate}) brightness(${o.brightness})`
    let chain: string
    const previous = this.lease
    if (refract) {
      const resolution = Math.min(1, Math.sqrt(MAP_BUDGET / (width * height)))
      const mapKey = `d|${shapeKey}|${opticsKey}|${round(resolution, 3)}`
      // scale은 곡선만으로 정해진다: 맵이 캐시에서 나와도 다시 그릴 필요가 없다
      const scale = scaleOf(shape, o)
      const href = scale > 0 ? rasterUrl(mapKey, () => buildDisplacementMap(shape, o, resolution)) : ''
      if (href && scale > 0) {
        this.lease = acquireFilter(root, { key: `${mapKey}|${o.dispersion}`, width, height, href, scale, dispersion: o.dispersion })
        chain = `${o.blur > 0 ? `blur(${o.blur}px) ` : ''}url(#${this.lease.id}) ${tail}`
      } else {
        this.lease = null
        chain = `${o.blur > 0 ? `blur(${o.blur}px) ` : ''}${tail}`
      }
      this.mode = 'refract'
    } else {
      this.lease = null
      chain = supportsBackdropFilter() ? `blur(${Math.max(o.blur, o.fallbackBlur)}px) ${tail}` : 'none'
      this.mode = 'frost'
    }
    previous?.release()
    s.setProperty('-webkit-backdrop-filter', chain)
    s.setProperty('backdrop-filter', chain)
    element.setAttribute('data-tobiglass', this.mode)
  }

  destroy(): void {
    if (this.dead) return
    this.dead = true
    observer()?.unobserve(this.element)
    instances.delete(this.element)
    this.clear()
  }
}

function scaleOf(shape: Shape, o: GlassOptions): number {
  const bevel = clamp(o.bevel, 0, Math.min(shape.width, shape.height) / 2)
  if (bevel <= 0) return 0
  const { max } = displacementCurve({ bevel, depth: o.depth, ior: o.ior, profile: o.profile })
  return max > 1e-4 ? (max * 255) / 127 : 0
}

const instances = new WeakMap<HTMLElement, Glass>()
let resize: ResizeObserver | null | undefined

function observer(): ResizeObserver | null {
  if (resize !== undefined) return resize
  resize =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver((entries) => {
          for (const entry of entries) instances.get(entry.target as HTMLElement)?.refresh()
        })
      : null
  return resize
}

/**
 * 요소를 유리로 만든다. 요소의 크기와 `border-radius`를 따르고, 크기가 바뀌면 스스로 다시 그린다.
 * 옵션 우선순위: 기본값 < CSS `--glass-*` < 여기 넘긴 값. 같은 요소에 다시 부르면 옵션만 갱신한다.
 * 서버(DOM 없음)에서는 아무 일도 하지 않는 핸들을 돌려준다.
 */
export function attachGlass(element: HTMLElement, options: Partial<GlassOptions> = {}): GlassHandle {
  if (typeof document === 'undefined' || !element) {
    return { element, mode: 'off', update() {}, refresh() {}, destroy() {} }
  }
  const existing = instances.get(element)
  if (existing) {
    existing.update(options)
    return existing
  }
  const glass = new Glass(element, options)
  instances.set(element, glass)
  return glass
}

/** 이 요소에 붙어 있는 유리 핸들. */
export const glassOf = (element: HTMLElement): GlassHandle | undefined => instances.get(element)
