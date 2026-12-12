import { buildDisplacementMap, buildDisplacementTiles, buildSpecularMap, buildSpecularTiles, displacementCompact, span, specularCompact } from '../core/map'
import { clamp, fitRadii, type Radii, type Shape } from '../core/math'
import { displacementCurve, type Profile } from '../core/optics'
import { acquireFilter, bmpUrl, cssImage, ensureStyles, rasterUrl, tileUrls, type FilterLease, type GlassRoot, type TileUrls } from './filter'
import { supportsBackdropFilter, supportsRefraction } from './support'
import { chooseBackend, loadWebGL, refractionBackend, webglCandidate, webglModule, type RefractionBackend } from './webgl'
import type { Tracked } from '../webgl/index'

/**
 * - `auto`: 엔진이 굴절 필터를 그리면(Chromium) 굴절, 아니면 WebGL2 굴절, 그것도 안 되면 frost.
 * - `refract`: 지원 여부와 무관하게 굴절 필터를 건다.
 * - `webgl`: 굴절 필터를 그리는 엔진에서도 WebGL2 경로를 쓴다 (비교·시험용).
 * - `frost`: 굴절 없이 흐림 + 채도 + 테두리 빛.
 * - `off`: 유리를 걷어 낸다.
 */
export type GlassMode = 'auto' | 'refract' | 'webgl' | 'frost' | 'off'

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
  /**
   * 지금 그리고 있는 방식. `webgl`은 페이지를 다시 그린 어림 그림을 굽힌다. 그 경로는 따로 불러오므로
   * 붙인 직후에는 `frost`였다가 첫 그림이 나오면 `webgl`이 된다 (`ready`가 그때 풀린다).
   */
  readonly mode: 'refract' | 'webgl' | 'frost' | 'off'
  /**
   * 지금 상태가 다 그려지면 풀린다. 큰 면의 굴절 맵은 메인 스레드 밖에서 인코딩되므로
   * 붙인 직후에는 굴절 없이 흐림·색만 걸려 있다가 맵이 오면 굴절이 더해진다.
   */
  readonly ready: Promise<void>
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
const MODES: readonly GlassMode[] = ['auto', 'refract', 'webgl', 'frost', 'off']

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
    // Tailwind 식 백분율(140%)도 받는다: 1.4
    const value = parseFloat(raw) / (raw.endsWith('%') ? 100 : 1)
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
  mode: 'refract' | 'webgl' | 'frost' | 'off' = 'off'
  /** WebGL 경로로 그리는 중이면 그 추적. */
  private tracked: Tracked | null = null
  /** WebGL 첫 그림이 나왔는지. */
  private drawn = false
  private options: Partial<GlassOptions>
  private lease: FilterLease | null = null
  private root: GlassRoot | null = null
  private key = ''
  private queued = false
  private dead = false
  /** 화면 가까이(위아래 한 화면 안)에 있는지. null이면 관찰 결과가 아직 없다. */
  near: boolean | null = null
  /** 마지막으로 잰 면적 (CSS px²)과 그때 화면 가까이였는지. 예산을 나눌 때 쓴다. */
  area = 0
  nearNow = false
  /** 모달 대화상자·팝오버(top layer) 안: 예산을 먼저 받는다 (페이지를 덮고 있으니 가장 잘 보인다) */
  top = false
  /** 예산 안에 들었는지. 들지 못하면 틴트만 남고 필터는 걸지 않는다. */
  granted = true
  /** 아직 인코딩 중인 맵 수. */
  private waiting = 0
  private settle: (() => void) | null = null
  private readyPromise: Promise<void> = Promise.resolve()
  /** 함께 그리기를 기다리는 중이면 그 일괄 그리기가 끝나는 약속. */
  after: Promise<void> | null = null
  private saved: { backdrop: string; webkit: string; hadAttr: boolean }
  /** 굴절을 거는 중이면 굴절 있는 필터와, 스크롤하는 동안 쓸 굴절 없는 필터(흐림·색만). */
  private moving = ''
  private still = ''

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
    viewport()?.observe(element)
    live.add(this)
    watchFrames()
    // 여러 개를 한꺼번에 붙이는 중이면 모아서 그린다 (읽기 전부, 그다음 쓰기 전부)
    if (gathering) gathering.add(this)
    else if (following) {
      // 같은 작업 안에서 두 번째 이후로 붙인 유리: 마이크로태스크에서 함께 그린다.
      // 하나씩 그리면 유리마다 앞 유리의 스타일 쓰기 때문에 레이아웃을 다시 계산한다
      following.list.add(this)
      this.after = following.done
    } else {
      this.render()
      follow()
    }
  }

  get ready(): Promise<void> {
    return this.after ? this.after.then(() => this.readyPromise) : this.readyPromise
  }

  /** 인코딩 중인 맵을 기다린다. 오면 다시 그린다 (그사이 모양이 바뀌었으면 새 맵을 쓴다). */
  private wait(job: Promise<unknown>): void {
    if (this.waiting++ === 0) this.readyPromise = new Promise((done) => (this.settle = done))
    job.then(
      () => this.arrived(),
      () => this.arrived(),
    )
  }

  private arrived(): void {
    this.key = ''
    if (!this.dead) this.refresh()
    if (--this.waiting === 0) {
      this.settle?.()
      this.settle = null
    }
  }

  update(options?: Partial<GlassOptions>): void {
    if (options) this.options = { ...this.options, ...options }
    this.refresh()
  }

  refresh(): void {
    if (this.dead || this.queued) return
    this.queued = true
    // 한 프레임에 여러 번 불려도 한 번만 그린다. 다른 유리와 함께 모아서 그린다
    queued.add(this)
    if (queued.size === 1) queueMicrotask(flushQueued)
  }

  /** 다음 일괄 그리기에서 빠지거나 그려졌음을 표시한다. */
  unqueue(): void {
    this.queued = false
  }

  private stopGL(): void {
    this.tracked?.stop()
    this.tracked = null
    this.drawn = false
  }

  private clear(): void {
    this.stopGL()
    this.moving = this.still = ''
    this.lease?.release()
    this.lease = null
    this.key = ''
    const s = this.element.style
    s.removeProperty('--tobiglass-specular')
    clearSpecularLayout(s)
    if (this.saved.backdrop) s.setProperty('backdrop-filter', this.saved.backdrop)
    else s.removeProperty('backdrop-filter')
    if (this.saved.webkit) s.setProperty('-webkit-backdrop-filter', this.saved.webkit)
    else s.removeProperty('-webkit-backdrop-filter')
    if (!this.saved.hadAttr) this.element.removeAttribute('data-tobiglass')
    this.element.removeAttribute('data-tobiglass-idle')
    this.mode = 'off'
  }

  render(): void {
    if (!this.dead) this.apply(this.measure())
  }

  /** 읽기만 한다: 여러 유리를 그릴 때 읽기를 먼저 다 해야 레이아웃을 한 번만 계산한다. */
  measure(): Measured | null {
    if (this.dead) return null
    const element = this.element
    if (!element.isConnected) return null
    const width = element.offsetWidth
    const height = element.offsetHeight
    const style = getComputedStyle(element)
    const o = sanitize({ ...DEFAULT_GLASS, ...readCss(style), ...this.options })
    const radii = width >= 1 && height >= 1 ? radiiOf(style, width, height) : ([0, 0, 0, 0] as Radii)
    const root = element.getRootNode() as GlassRoot
    // 화면에서 멀면 굴절을 내려놓는다: backdrop-filter는 요소마다 GPU 렌더 패스를 하나씩 쓴다
    const near = this.near ?? isNear(element)
    // GPU는 보이는 부분만 처리한다: 화면보다 큰 면도 화면 하나만큼만 센다
    this.area = o.mode === 'off' ? 0 : Math.min(width * height, typeof innerWidth === 'number' ? innerWidth * innerHeight : Infinity)
    this.nearNow = near
    this.top = near && inTopLayer(element)
    return { width, height, o, radii, root, near }
  }

  /** 쓰기만 한다. */
  apply(m: Measured | null): void {
    if (!m || this.dead) return
    const element = this.element
    const { width, height, o, root } = m
    // 화면 가까이 있고 예산 안에 든 것만 필터를 건다
    const near = m.near && this.granted
    if (o.mode === 'off' || width < 1 || height < 1) {
      if (this.mode !== 'off') this.clear()
      return
    }
    const refract = o.mode === 'refract' || (o.mode === 'auto' && refractionBackend() !== 'webgl' && supportsRefraction())
    // 굴절 필터를 그리지 못하는 엔진: WebGL2로 굽힌다 (크로뮴은 `webgl`로 시킬 때만)
    const gl = !refract && (o.mode === 'webgl' || o.mode === 'auto') && webglCandidate(element)
    const shape: Shape = { width, height, radii: m.radii }
    const shapeKey = `${width}x${height}:${shape.radii.map((r) => round(r, 1)).join(',')}`
    const opticsKey = `${round(o.bevel)}:${round(o.depth)}:${round(o.ior, 3)}:${o.profile}`
    const key = [refract ? 'r' : gl ? `g${+this.drawn}` : 'f', shapeKey, opticsKey, o.blur, o.saturate, o.brightness, o.dispersion, o.specular, o.light, o.fallbackBlur].join('|')
    // 쉬는 이유(멀다/예산)가 바뀌어도 필터는 같다: 표시는 키와 상관없이 맞춘다
    const idle = near ? null : m.near ? 'budget' : 'far'
    if (element.getAttribute('data-tobiglass-idle') !== idle) {
      if (idle) element.setAttribute('data-tobiglass-idle', idle)
      else element.removeAttribute('data-tobiglass-idle')
    }
    const fullKey = (near ? 'n|' : 'x|') + key
    if (fullKey === this.key && root === this.root) return
    this.key = fullKey

    if (root !== this.root) {
      // 다른 루트로 옮겨졌다: 필터는 url(#id)를 같은 트리에서만 찾는다
      this.lease?.release()
      this.lease = null
      this.root = root
    }
    ensureStyles(root)

    const s = element.style
    if (!near || !gl) this.stopGL()
    if (!near) {
      // 틴트·그림자·속성은 그대로 두고 비싼 것만 뗀다: 다가오면 다시 붙는다
      this.lease?.release()
      this.lease = null
      this.moving = this.still = ''
      if (this.saved.backdrop) s.setProperty('backdrop-filter', this.saved.backdrop)
      else s.removeProperty('backdrop-filter')
      if (this.saved.webkit) s.setProperty('-webkit-backdrop-filter', this.saved.webkit)
      else s.removeProperty('-webkit-backdrop-filter')
      this.mode = refract ? 'refract' : gl && webglModule() ? 'webgl' : 'frost'
      element.setAttribute('data-tobiglass', this.mode)
      return
    }

    if (gl) this.follow(element, o)
    const glOn = gl && this.drawn

    // 테두리 빛: 모든 엔진에서 같다 (WebGL 경로는 셰이더가 함께 그린다)
    if (glOn) {
      s.setProperty('--tobiglass-specular', 'none')
      clearSpecularLayout(s)
    } else if (o.specular > 0) {
      // 선이 또렷하도록 기기 화소에 맞춘다
      const dpr = clamp(Math.ceil(typeof devicePixelRatio === 'number' ? devicePixelRatio : 1), 1, 2)
      const specular = { angle: o.light, intensity: o.specular, width: 1.5 }
      const compact = specularCompact(shape, specular, dpr)
      if (compact) {
        // 조각 맵: 크기가 바뀌어도 같은 그림이라 다시 만들 일이 없다. 배경 여러 겹으로 붙인다
        const set = tileUrls(`s|${keyOf(compact)}|${o.specular}|${o.light}|${dpr}`, () => buildSpecularTiles(shape, specular, dpr)!, cssImage)
        s.setProperty('--tobiglass-specular', set.pieces.every((p) => p.href) ? set.pieces.map((p) => p.href).join() : 'none')
        // 자리는 지금 크기로 px에 둔다 (크기가 바뀌면 다시 그리며 맞춘다)
        const at = (i: 0 | 1) => set.pieces.map((p) => `${span(p.x, width, set.size)[i]}px ${span(p.y, height, set.size)[i]}px`).join()
        s.setProperty('--tobiglass-specular-position', at(0))
        s.setProperty('--tobiglass-specular-size', at(1))
      } else {
        clearSpecularLayout(s)
        // 큰 면에서는 예산 안으로 낮춘다
        const res = round(Math.min(dpr, Math.sqrt(SPECULAR_BUDGET / (width * height))), 2)
        const url = rasterUrl(`s|${shapeKey}|${o.specular}|${o.light}|${res}`, () => buildSpecularMap(shape, specular, res))
        if (typeof url === 'string') s.setProperty('--tobiglass-specular', url ? `url("${url}")` : 'none')
        else this.wait(url)
      }
    } else {
      s.removeProperty('--tobiglass-specular')
      clearSpecularLayout(s)
    }

    const tail = `saturate(${o.saturate}) brightness(${o.brightness})`
    let chain: string
    let still = ''
    const previous = this.lease
    if (refract) {
      // scale은 곡선만으로 정해진다: 맵이 캐시에서 나와도 다시 그릴 필요가 없다
      const scale = scaleOf(shape, o)
      const compact = scale > 0 ? displacementCompact(shape, o) : null
      let tiles: TileUrls | undefined
      let made: string | Promise<string> = ''
      let mapKey: string
      if (compact) {
        // 조각 맵: 모서리와 띠만 만들고 필터가 늘여 붙인다. 크기가 바뀌어도 맵은 캐시에서 나온다
        mapKey = `d|${keyOf(compact)}|${opticsKey}`
        const set = tileUrls(mapKey, () => buildDisplacementTiles(shape, o)!, (map) => bmpUrl(map))
        // 캔버스가 없으면 맵을 만들 수 없다: 굴절 없이 둔다
        if (set.pieces.every((p) => p.href)) tiles = set
        mapKey += `|${width}x${height}`
      } else {
        const resolution = Math.min(1, Math.sqrt(MAP_BUDGET / (width * height)))
        mapKey = `d|${shapeKey}|${opticsKey}|${round(resolution, 3)}`
        made = scale > 0 ? rasterUrl(mapKey, () => buildDisplacementMap(shape, o, resolution)) : ''
      }
      // 맵이 아직 인코딩 중이면 굴절 없이 흐림·색만 먼저 건다
      const href = typeof made === 'string' ? made : ''
      if (typeof made !== 'string') this.wait(made)
      if ((href || tiles) && scale > 0) {
        this.lease = acquireFilter(root, { key: `${mapKey}|${o.dispersion}`, width, height, href, tiles, scale, dispersion: o.dispersion })
        chain = `${o.blur > 0 ? `blur(${o.blur}px) ` : ''}url(#${this.lease.id}) ${tail}`
        still = `${o.blur > 0 ? `blur(${o.blur}px) ` : ''}${tail}`
      } else {
        this.lease = null
        chain = `${o.blur > 0 ? `blur(${o.blur}px) ` : ''}${tail}`
      }
      this.mode = 'refract'
    } else if (glOn) {
      // 캔버스가 뒤를 다 덮는다: 브라우저의 흐림은 쓸모없는 GPU 일이다
      this.lease = null
      chain = 'none'
      this.mode = 'webgl'
    } else {
      this.lease = null
      chain = supportsBackdropFilter() ? `blur(${Math.max(o.blur, o.fallbackBlur)}px) ${tail}` : 'none'
      this.mode = 'frost'
    }
    previous?.release()
    this.moving = still ? chain : ''
    this.still = still
    this.show(still && scrolling ? still : chain)
    element.setAttribute('data-tobiglass', this.mode)
  }

  private show(chain: string): void {
    const s = this.element.style
    s.setProperty('-webkit-backdrop-filter', chain)
    s.setProperty('backdrop-filter', chain)
  }

  /** 스크롤이 시작되거나 멈췄다: 굴절만 떼거나 되붙인다. 맵·필터·예산은 그대로라 읽기 없이 쓰기 두 번이다. */
  pause(on: boolean): void {
    if (this.still && !this.dead) this.show(on ? this.still : this.moving)
  }

  /** WebGL 경로: 모듈을 불러오고, 추적을 시작하거나 값을 넘긴다. 첫 그림이 나오면 다시 그린다. */
  private follow(element: HTMLElement, o: GlassOptions): void {
    const params = { bevel: o.bevel, depth: o.depth, ior: o.ior, profile: o.profile, blur: o.blur, saturate: o.saturate, brightness: o.brightness, dispersion: o.dispersion, specular: o.specular, light: o.light }
    if (this.tracked) return this.tracked.update(params)
    const module = webglModule()
    // 불러온 뒤 바로 다시 그려 추적을 시작한다: ready는 첫 그림까지 기다린다
    if (module === undefined)
      return this.wait(
        loadWebGL().then(() => {
          this.key = ''
          this.render()
        }),
      )
    if (!module) return
    let settle!: () => void
    const first = new Promise<void>((done) => (settle = done))
    this.tracked = module.track(element, params, {
      drawn: () => {
        this.drawn = true
        settle()
      },
      lost: () => {
        this.tracked = null
        this.drawn = false
        settle()
        this.key = ''
        this.refresh()
      },
    })
    if (this.tracked) this.wait(first)
  }

  destroy(): void {
    if (this.dead) return
    this.dead = true
    observer()?.unobserve(this.element)
    viewport()?.unobserve(this.element)
    instances.delete(this.element)
    live.delete(this)
    allocateSoon()
    this.clear()
  }
}

const keyOf = (shape: Shape): string => `${shape.width}x${shape.height}:${shape.radii.map((r) => round(r, 2)).join(',')}`

function clearSpecularLayout(s: CSSStyleDeclaration): void {
  s.removeProperty('--tobiglass-specular-position')
  s.removeProperty('--tobiglass-specular-size')
}

function scaleOf(shape: Shape, o: GlassOptions): number {
  const bevel = clamp(o.bevel, 0, Math.min(shape.width, shape.height) / 2)
  if (bevel <= 0) return 0
  const { max } = displacementCurve({ bevel, depth: o.depth, ior: o.ior, profile: o.profile })
  return max > 1e-4 ? (max * 255) / 127 : 0
}

interface Measured {
  width: number
  height: number
  o: GlassOptions
  radii: Radii
  root: GlassRoot
  near: boolean
}

/** 모아서 그리기: 모든 유리를 먼저 읽고, 그다음 모두 쓴다. 번갈아 하면 유리마다 레이아웃을 다시 계산한다. */
function flush(list: Iterable<Glass>): void {
  const measured: [Glass, Measured | null][] = []
  for (const glass of list) measured.push([glass, glass.measure()])
  // 새로 잰 면적으로 예산을 다시 나눈다. 바뀐 다른 유리는 다음 일괄 그리기에서 따라온다
  allocate(new Set(measured.map(([g]) => g)))
  for (const [glass, m] of measured) glass.apply(m)
}

// ── 예산: 화면에 동시에 걸리는 필터 면적의 상한 ─────────────────────────────────────
// backdrop-filter는 요소마다 GPU 렌더 패스를 쓰고, 비용은 면적에 비례한다. 화면 하나에
// 유리가 아주 많으면 GPU가 프레임을 놓치거나 메모리가 모자라 화면이 검게 비기도 한다.
// 그래서 가까이 있는 유리의 면적 합에 상한을 두고, 넘치는 것은 틴트만 남긴다 (작은 것부터 채운다:
// 버튼·칩은 싸고 많으며 누를 때 굴절이 가장 잘 보인다). 프레임이 늦으면 상한을 낮추고, 여유가 생기면 되돌린다.

const live = new Set<Glass>()
const BASE_BUDGET = 1.5
let budget = BASE_BUDGET
let ceiling = BASE_BUDGET
let adaptive = true

function allocate(skip?: Set<Glass>): void {
  const limit = budget * (typeof innerWidth === 'number' ? innerWidth * innerHeight : 1e12)
  // top layer(모달·팝오버) 먼저, 그다음 작은 것부터
  const near = [...live].filter((g) => g.nearNow && g.area > 0).sort((a, b) => Number(b.top) - Number(a.top) || a.area - b.area)
  let used = 0
  const changed: Glass[] = []
  for (const glass of near) {
    // 모달·팝오버는 예산을 넘어도 건다: 화면의 주인공이고, 면적은 화면 하나로 막혀 있다
    const fits = glass.top || used + glass.area <= limit
    if (fits) used += glass.area
    if (fits !== glass.granted) {
      glass.granted = fits
      if (!skip?.has(glass)) changed.push(glass)
    }
  }
  // 멀어진 것은 다음에 가까워질 때를 위해 자격을 돌려준다 (그때 다시 나눈다)
  for (const glass of live) if (!glass.nearNow && !glass.granted) glass.granted = true
  for (const glass of changed) glass.refresh()
}

let allocating = false
function allocateSoon(): void {
  if (allocating) return
  allocating = true
  queueMicrotask(() => {
    allocating = false
    allocate()
  })
}

/**
 * 화면에 동시에 필터를 걸 유리 면적의 상한을 화면 넓이의 배수로 정한다 (기본 1.5).
 * `adaptive`(기본 켜짐)면 프레임이 늦을 때 이 값 아래로 낮췄다가 여유가 생기면 되돌린다.
 * 넘치는 유리는 틴트·그림자만 남고 `data-tobiglass-idle="budget"`이 붙는다.
 */
/**
 * 굴절 필터를 그리지 못하는 엔진(Safari, Firefox)에서 쓸 길을 전역으로 정한다.
 * - `auto` (기본): WebGL2로 굽히고, 안 되면 frost.
 * - `frost`: WebGL 경로를 쓰지 않는다 (그 파일도 불러오지 않는다). Chromium의 굴절은 그대로다.
 *   전역 번들은 `<script src="…tobiglass.global.js" data-webgl="off">`로 같은 설정을 한다.
 * - `webgl`: Chromium에서도 `mode: 'auto'`인 유리를 WebGL2 경로로 그린다 (비교·시험용).
 * 이미 붙은 유리도 바로 다시 고른다.
 */
export function setRefractionBackend(value: RefractionBackend): void {
  chooseBackend(value)
  for (const glass of live) glass.refresh()
}

export { refractionBackend, type RefractionBackend }

export function setGlassBudget(viewports: number, options: { adaptive?: boolean } = {}): void {
  ceiling = budget = Math.max(0, viewports)
  if (options.adaptive !== undefined) adaptive = options.adaptive
  allocate()
}

/** 지금 쓰는 상한 (화면 넓이의 배수). */
export const glassBudget = (): number => budget

/**
 * 잰 프레임 간격(`typical`, ms)으로 다음 예산을 정한다. 내부용, 테스트를 위해 내보낸다.
 * 늦다는 판정은 화면 주기(`period`)에 맞춘다: 30Hz 화면의 33ms는 정상이다. 60Hz 이상에서는 예전 기준(22/18ms) 그대로다.
 * 결과는 사용자가 정한 상한(`ceiling`)을 넘지 않는다: 0으로 끈 예산이 다시 올라가면 안 된다.
 */
export function nextBudget(typical: number, period: number, current: number, ceiling: number): number {
  const slow = Math.max(22, period * 1.35)
  const fast = Math.max(18, period * 1.1)
  const next = typical > slow ? Math.max(0.25, current * 0.7) : typical < fast ? current * 1.15 : current
  return Math.min(ceiling, next)
}

// 프레임 간격을 잠깐씩 잰다: 늘 돌리면 그 자체가 비용이므로 스크롤·로드 직후 1초만
let period = Infinity
let sampling = false
let watching = false
function watchFrames(): void {
  if (watching || typeof requestAnimationFrame !== 'function' || typeof addEventListener !== 'function') return
  watching = true
  addEventListener('scroll', sample, { passive: true, capture: true })
  addEventListener('scroll', scrolled, { passive: true, capture: true })
  addEventListener('resize', allocateSoon, { passive: true })
  sample()
}

function sample(): void {
  if (sampling || !adaptive) return
  sampling = true
  const gaps: number[] = []
  let last = 0
  const step = (now: number) => {
    // 숨은 탭이나 긴 멈춤은 렌더링 비용이 아니다
    if (last && now - last < 120) gaps.push(now - last)
    last = now
    if (gaps.length < 45) return void requestAnimationFrame(step)
    sampling = false
    gaps.sort((a, b) => a - b)
    // 화면 주기는 지금까지 본 가장 짧은 간격으로 어림한다 (튀는 값을 피해 하위 10%)
    period = Math.min(period, gaps[Math.floor(gaps.length * 0.1)] ?? period)
    const next = nextBudget(gaps[Math.floor(gaps.length * 0.6)] ?? 16, period, budget, ceiling)
    if (Math.abs(next - budget) > 1e-3) {
      budget = next
      allocate()
    }
  }
  requestAnimationFrame(step)
}

// ── 스크롤하는 동안 굴절 멈춤 ────────────────────────────────────────────────────
// 굴절 필터는 뒤가 움직이는 프레임마다 다시 계산된다: 유리가 많은 화면에서 스크롤이 끊기는 가장 큰 원인이다.
// 스크롤 중에는 가장자리 휨이 거의 보이지 않으니 흐림·색만 남기고, 멈추고 잠시 뒤에 다시 휜다.
// 바꾸는 것은 인라인 backdrop-filter 한 줄뿐이다 (전환 효과 없음: 동작 줄이기 설정과 상관없이 움직임이 없다).
let pauseMs = 250
let scrolling = false
let resumeTimer: ReturnType<typeof setTimeout> | undefined

function scrolled(): void {
  if (pauseMs <= 0) return
  clearTimeout(resumeTimer)
  resumeTimer = setTimeout(resume, pauseMs)
  if (scrolling) return
  scrolling = true
  for (const glass of live) glass.pause(true)
}

function resume(): void {
  resumeTimer = undefined
  if (!scrolling) return
  scrolling = false
  for (const glass of live) glass.pause(false)
}

/**
 * 스크롤하는 동안 굴절을 멈추고, 스크롤이 멈춘 뒤 `ms`만큼 지나면 다시 휜다 (기본 250).
 * 멈춘 동안에도 흐림·색·테두리 빛·그림자는 그대로다. 0이면 스크롤 중에도 늘 굴절한다.
 * 문서와 일반 요소의 스크롤을 본다 (섀도 트리 안 스크롤 영역의 scroll 이벤트는 밖으로 나오지 않아 멈추지 않는다).
 */
export function setGlassScrollPause(ms: number): void {
  // 숫자가 아니면 지금 값을 그대로 둔다
  if (!Number.isFinite(ms)) return
  pauseMs = Math.max(0, ms)
  if (pauseMs <= 0) {
    clearTimeout(resumeTimer)
    resume()
  }
}

const queued = new Set<Glass>()
function flushQueued(): void {
  const list = [...queued]
  queued.clear()
  for (const glass of list) glass.unqueue()
  flush(list)
}

let gathering: Set<Glass> | null = null

/**
 * 따로따로 부른 attachGlass(React 효과, 반복문)도 모아 그린다: 첫 유리는 바로 그려 핸들이 곧바로 쓸 수
 * 있고, 같은 작업에서 뒤따르는 유리는 다음 마이크로태스크(그리기 전)에 한 번 읽고 한 번 쓴다.
 */
let following: { list: Set<Glass>; done: Promise<void> } | null = null
function follow(): void {
  const list = new Set<Glass>()
  following = {
    list,
    done: new Promise((resolve) =>
      queueMicrotask(() => {
        following = null
        for (const glass of list) glass.after = null
        try {
          if (list.size) flush(list)
        } finally {
          resolve()
        }
      }),
    ),
  }
}

/**
 * 안에서 붙이는 유리를 모아 한 번에 그린다 (자동 부착, 요소 여러 개). 안에서 붙인 핸들은
 * 함수가 끝날 때 그려져 있다.
 */
export function batchGlass(run: () => void): void {
  if (gathering) return run()
  const list = new Set<Glass>()
  gathering = list
  try {
    run()
  } finally {
    gathering = null
    flush(list)
  }
}

/**
 * 이 노드들 안(자기 자신 포함)의 유리를 다시 읽는다. 조상의 클래스가 바뀌어
 * `--glass-*` 값이 달라졌을 수 있을 때 쓴다 (예: `<html class="dark">`).
 */
export function refreshGlassWithin(nodes: Iterable<Node>): void {
  const roots = [...nodes]
  if (!roots.length) return
  for (const glass of live) if (roots.some((node) => node.contains(glass.element))) glass.refresh()
}

const instances = new WeakMap<HTMLElement, Glass>()
let resize: ResizeObserver | null | undefined
let seen: IntersectionObserver | null | undefined

/** 위아래·좌우로 한 화면만큼 넓힌 영역. 그 안에 들어오기 전에 굴절을 준비한다. */
const MARGIN = '100%'

let topSelector: string | null | undefined
/** 열린 모달 대화상자나 팝오버 안인지 (섀도 트리와 슬롯을 거슬러 올라간다). */
function inTopLayer(element: HTMLElement): boolean {
  if (topSelector === undefined) {
    topSelector = null
    for (const candidate of [':modal, :popover-open', ':modal', 'dialog[open]']) {
      try {
        element.matches(candidate)
        topSelector = candidate
        break
      } catch {
        // 이 엔진은 이 선택자를 모른다: 더 단순한 것으로
      }
    }
  }
  if (!topSelector) return false
  let node: Element | null = element
  while (node) {
    if (node.matches(topSelector)) return true
    node = node.assignedSlot ?? node.parentElement ?? ((node.getRootNode() as ShadowRoot).host || null)
  }
  return false
}

function isNear(element: HTMLElement): boolean {
  if (typeof innerHeight !== 'number') return true
  const r = element.getBoundingClientRect()
  const h = innerHeight
  const w = innerWidth
  return r.bottom >= -h && r.top <= 2 * h && r.right >= -w && r.left <= 2 * w
}

function viewport(): IntersectionObserver | null {
  if (seen !== undefined) return seen
  seen =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              const glass = instances.get(entry.target as HTMLElement)
              if (!glass || glass.near === entry.isIntersecting) continue
              glass.near = entry.isIntersecting
              glass.nearNow = entry.isIntersecting
              glass.refresh()
            }
          },
          { rootMargin: MARGIN },
        )
      : null
  return seen
}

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
    return { element, mode: 'off', ready: Promise.resolve(), update() {}, refresh() {}, destroy() {} }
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
