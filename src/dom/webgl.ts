import type * as Module from '../webgl/index'

// WebGL 굴절 경로를 필요할 때만 불러온다: 코어 번들에는 넣지 않는다.
// 모듈 빌드는 동적 import(번들러가 청크로 나눈다), 전역 번들은 옆의 tobiglass.webgl.global.js를 스크립트로 붙인다.

export type WebGLModule = typeof Module

declare const __TOBIGLASS_GLOBAL__: boolean | undefined

/** undefined: 아직 없음, null: 이 엔진에서 쓸 수 없음. */
let loaded: WebGLModule | null | undefined
let pending: Promise<WebGLModule | null> | null = null

// 전역 번들이 실행되는 동안의 <script>: 같은 폴더에서 WebGL 파일을 찾는다
const own = typeof document !== 'undefined' ? (document.currentScript as HTMLScriptElement | null) : null

export type RefractionBackend = 'auto' | 'frost' | 'webgl'

// 전역 번들을 data-webgl="off"로 넣었으면 WebGL 경로를 쓰지 않는다 (CSP가 스크립트를 더 막는 곳 등)
let backend: RefractionBackend = own?.getAttribute('data-webgl') === 'off' ? 'frost' : 'auto'

/** 굴절 필터를 그리지 못하는 엔진에서 쓸 길. */
export const refractionBackend = (): RefractionBackend => backend

export function chooseBackend(value: RefractionBackend): void {
  backend = value === 'frost' || value === 'webgl' ? value : 'auto'
}

/** 불러온 모듈 (아직이면 undefined, 쓸 수 없으면 null). */
export const webglModule = (): WebGLModule | null | undefined => loaded

/** 이 요소에서 WebGL 굴절을 시도할 만한지: 자식을 둘 수 있고, 투명도를 줄이라는 설정이 없어야 한다. */
export function webglCandidate(element: HTMLElement): boolean {
  if (backend === 'frost' || loaded === null || typeof OffscreenCanvas !== 'function' || typeof matchMedia !== 'function') return false
  if (/^(IMG|VIDEO|CANVAS|INPUT|TEXTAREA|SELECT|IFRAME|OBJECT|EMBED|AUDIO|BR|HR|WBR)$/.test(element.tagName)) return false
  return !matchMedia('(prefers-reduced-transparency: reduce), (forced-colors: active)').matches
}

/** 모듈을 불러온다. 실패하거나 WebGL2가 없으면 null. */
export function loadWebGL(): Promise<WebGLModule | null> {
  pending ??= (typeof __TOBIGLASS_GLOBAL__ !== 'undefined' && __TOBIGLASS_GLOBAL__ ? fromScript() : import('../webgl/index')).then(
    (m) => (loaded = m.supported() ? m : null),
    () => (loaded = null),
  )
  return pending
}

function fromScript(): Promise<WebGLModule> {
  return new Promise((resolve, reject) => {
    // 페이지가 이미 WebGL 파일을 넣었다면 그대로 쓴다
    const ready = (globalThis as { TobiGlassWebGL?: WebGLModule }).TobiGlassWebGL
    if (ready) return resolve(ready)
    const base = own?.src
    if (!base) return reject(new Error('tobiglass: no script URL'))
    const tag = document.createElement('script')
    tag.src = new URL('tobiglass.webgl.global.js', base).href
    tag.async = true
    tag.onload = () => {
      const m = (globalThis as { TobiGlassWebGL?: WebGLModule }).TobiGlassWebGL
      if (m) resolve(m)
      else reject(new Error('tobiglass: WebGL file did not load'))
    }
    tag.onerror = reject
    document.head.appendChild(tag)
  })
}
