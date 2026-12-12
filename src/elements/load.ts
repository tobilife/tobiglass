// 전역 번들에 들어가는 작은 부분: 페이지에 늦게 붙는 컨트롤의 태그가 보이면 옆의 tobiglass.controls.global.js를 붙인다.
// 컨트롤을 쓰지 않는 페이지는 이 파일 몇 백 바이트만 낸다. WebGL 경로(src/dom/webgl.ts)와 같은 방식이다.

/** controls.ts가 정의하는 태그. 묶음 안의 `<tobi-radio>`는 `<tobi-radio-group>`이 부르므로 따로 보지 않아도 되지만, 홀로 쓴 것도 깨운다. */
export const CONTROL_TAGS = ['tobi-radio-group', 'tobi-radio', 'tobi-listbox', 'tobi-disclosure'] as const

const FILE = 'tobiglass.controls.global.js'
const SELECTOR = CONTROL_TAGS.join(',')

// 전역 번들이 실행되는 동안의 <script>: 같은 폴더에서 컨트롤 파일을 찾는다
const own = typeof document !== 'undefined' ? (document.currentScript as HTMLScriptElement | null) : null

let pending: Promise<void> | null = null

/**
 * 컨트롤 파일을 불러온다 (한 번만). 태그가 페이지에 있으면 저절로 불리므로, 스크립트에서 값을 읽기 전에 기다릴 때만 쓴다:
 * `await TobiGlass.loadControls()` 또는 `await customElements.whenDefined('tobi-listbox')`.
 */
export function loadControls(): Promise<void> {
  pending ??= new Promise<void>((resolve, reject) => {
    if (typeof document === 'undefined') return reject(new Error('tobiglass: no document'))
    // 페이지가 이미 넣었다면(CSP 때문에 직접 넣는 곳) 그대로 쓴다
    if ((globalThis as { TobiGlassControls?: unknown }).TobiGlassControls) return resolve()
    const base = own?.src
    if (!base) return reject(new Error('tobiglass: no script URL'))
    // 페이지가 넣은 컨트롤 파일(다른 주소여도 같은 파일 이름)이 아직 오는 중이면 그것을 기다린다
    const tag = Array.from(document.scripts).find((script) => script.src.split(/[?#]/)[0]!.endsWith('/' + FILE)) ?? document.createElement('script')
    tag.addEventListener('load', () => resolve(), { once: true })
    tag.addEventListener(
      'error',
      () => {
        // 다음 시도가 이 실패한 태그를 기다리지 않게 뗀다
        tag.remove()
        reject(new Error(`tobiglass: ${FILE} did not load`))
      },
      { once: true },
    )
    if (!tag.isConnected) {
      tag.src = new URL(FILE, base).href
      ;(document.head ?? document.documentElement).appendChild(tag)
    }
  }).catch((error: unknown) => {
    // 실패는 남기지 않는다: 다음 부름이 다시 시도한다
    pending = null
    throw error
  })
  return pending
}

const wanted = (node: Node): boolean => node instanceof Element && (node.matches(SELECTOR) || node.querySelector(SELECTOR) !== null)

/**
 * 문서에 컨트롤 태그가 나타나면 불러온다: 지금 있는 것, 파싱되며 들어오는 것, 스크립트가 나중에 넣는 것 모두.
 * 한 번 찾으면 지켜보기를 멈춘다. 전역 번들의 `data-controls="off"`면 아무것도 하지 않는다 (페이지가 직접 넣는다).
 */
export function watchControls(doc: Document): void {
  if (own?.getAttribute('data-controls') === 'off' || typeof MutationObserver !== 'function') return
  const start = (): void => {
    observer.disconnect()
    loadControls().catch((error: unknown) => console.error(error))
  }
  const observer = new MutationObserver((records) => {
    if (records.some((record) => Array.from(record.addedNodes).some(wanted))) start()
  })
  if (doc.querySelector(SELECTOR)) start()
  else observer.observe(doc.documentElement, { childList: true, subtree: true })
}
