import { attachGlass, type GlassHandle } from '../dom/glass'
import { Base, define } from './shared'

export type ToastType = 'default' | 'success' | 'error' | 'warning'

export interface ToastOptions {
  title: string
  description?: string
  type?: ToastType
  /** 자동으로 사라지기까지 (ms). 0이면 닫을 때까지 남는다. 기본 4000. */
  duration?: number
  /** 토스트 안의 버튼. */
  action?: { label: string; onClick: () => void }
}

const TEMPLATE = `<style>
:host{position:fixed;z-index:2147483000;display:flex;flex-direction:column;gap:10px;padding:16px;box-sizing:border-box;width:min(380px,100vw);pointer-events:none;inset:auto 0 0 auto;font:14px/1.4 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--toast-color,#fff)}
:host([position^="top"]){inset:0 0 auto auto;flex-direction:column-reverse}
:host([position$="left"]){right:auto;left:0}
:host([position$="center"]){right:auto;left:50%;translate:-50% 0}
.toast{pointer-events:auto;box-sizing:border-box;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:4px 12px;padding:14px 14px 14px 16px;border-radius:var(--toast-radius,22px);--glass-tint:var(--toast-tint,rgb(30 30 40/.55));--glass-blur:12;--glass-bevel:12;--glass-depth:20;--glass-shadow:0 14px 40px -12px rgb(0 0 0/.5),0 1px 3px rgb(0 0 0/.2);opacity:0;translate:0 16px;scale:.96;transition:opacity .2s ease-out,translate .32s cubic-bezier(.2,1.3,.4,1),scale .32s cubic-bezier(.2,1.3,.4,1)}
:host([position^="top"]) .toast{translate:0 -16px}
.toast.in{opacity:1;translate:0 0;scale:1}
.dot{width:8px;height:8px;border-radius:50%;background:var(--toast-accent,rgb(255 255 255/.7))}
.toast[data-type=success] .dot{background:#34c759}.toast[data-type=error] .dot{background:#ff453a}.toast[data-type=warning] .dot{background:#ffd60a}
.text{min-width:0}.title{font-weight:600;overflow-wrap:anywhere}.desc{opacity:.8;overflow-wrap:anywhere}
.buttons{display:flex;gap:6px;align-items:center}
button{appearance:none;border:0;font:inherit;color:inherit;cursor:pointer;border-radius:999px;background:rgb(255 255 255/.16);padding:6px 12px;font-weight:600}
button.x{width:28px;height:28px;padding:0;font-size:16px;line-height:1;background:transparent;opacity:.7}
button:hover{opacity:1;background:rgb(255 255 255/.24)}
button:focus-visible{outline:2px solid currentColor;outline-offset:2px}
@media (prefers-reduced-motion:reduce){.toast{transition:opacity .15s;translate:0 0!important;scale:1}}
@media (forced-colors:active){.toast{border:1px solid CanvasText}}
</style>`

interface Live {
  node: HTMLElement
  glass: GlassHandle
  timer: number
  left: number
  since: number
}

let serial = 0

/**
 * `<tobi-toaster>` — 유리 토스트가 쌓이는 자리. 문서에 없으면 `toast()`가 하나 만든다.
 * 속성: `position`(`bottom-right` 기본, `bottom-left`, `bottom-center`, `top-right`, `top-left`, `top-center`), `max`(동시에 보이는 수, 기본 4), `label`.
 * 글자는 전부 textContent로 넣으므로 HTML로 해석되지 않는다.
 */
export class TobiToaster extends Base {
  private live = new Map<number, Live>()

  constructor() {
    super()
    this.attachShadow({ mode: 'open' }).innerHTML = TEMPLATE
  }

  connectedCallback(): void {
    if (!this.hasAttribute('role')) this.setAttribute('role', 'region')
    if (!this.hasAttribute('aria-label')) this.setAttribute('aria-label', this.getAttribute('label') ?? 'Notifications')
  }

  disconnectedCallback(): void {
    for (const id of [...this.live.keys()]) this.remove_(id)
  }

  /** 토스트를 띄우고 id를 돌려준다. */
  add(options: ToastOptions): number {
    const id = ++serial
    const type = options.type ?? 'default'
    const node = document.createElement('div')
    node.className = 'toast'
    node.dataset.type = type
    node.setAttribute('part', 'toast')
    // 오류는 바로 읽히고, 나머지는 하던 말을 끊지 않는다
    node.setAttribute('role', type === 'error' ? 'alert' : 'status')
    node.setAttribute('aria-atomic', 'true')

    const dot = document.createElement('span')
    dot.className = 'dot'
    dot.setAttribute('aria-hidden', 'true')
    const text = document.createElement('div')
    text.className = 'text'
    const title = document.createElement('div')
    title.className = 'title'
    title.textContent = String(options.title)
    text.appendChild(title)
    if (options.description) {
      const desc = document.createElement('div')
      desc.className = 'desc'
      desc.textContent = String(options.description)
      text.appendChild(desc)
    }
    const buttons = document.createElement('div')
    buttons.className = 'buttons'
    if (options.action) {
      const action = document.createElement('button')
      action.type = 'button'
      action.textContent = String(options.action.label)
      const run = options.action.onClick
      action.addEventListener('click', () => {
        this.dismiss(id)
        run()
      })
      buttons.appendChild(action)
    }
    const close = document.createElement('button')
    close.type = 'button'
    close.className = 'x'
    close.setAttribute('aria-label', 'Dismiss')
    close.textContent = '×'
    close.addEventListener('click', () => this.dismiss(id))
    buttons.appendChild(close)
    node.append(dot, text, buttons)
    this.shadowRoot!.appendChild(node)

    const duration = Number.isFinite(options.duration) ? Math.max(0, options.duration as number) : 4000
    const entry: Live = { node, glass: attachGlass(node), timer: 0, left: duration, since: 0 }
    this.live.set(id, entry)
    const start = () => {
      if (entry.left <= 0) return
      entry.since = Date.now()
      entry.timer = window.setTimeout(() => this.dismiss(id), entry.left)
    }
    const pause = () => {
      if (!entry.timer) return
      clearTimeout(entry.timer)
      entry.timer = 0
      entry.left = Math.max(300, entry.left - (Date.now() - entry.since))
    }
    // 읽는 동안에는 사라지지 않는다
    node.addEventListener('pointerenter', pause)
    node.addEventListener('pointerleave', start)
    node.addEventListener('focusin', pause)
    node.addEventListener('focusout', start)
    requestAnimationFrame(() => node.classList.add('in'))
    start()

    const max = Math.max(1, Number(this.getAttribute('max')) || 4)
    const ids = [...this.live.keys()]
    for (const old of ids.slice(0, Math.max(0, ids.length - max))) this.dismiss(old)
    return id
  }

  /** 하나를 닫는다. id가 없으면 전부. */
  dismiss(id?: number): void {
    if (id === undefined) {
      for (const each of [...this.live.keys()]) this.dismiss(each)
      return
    }
    const entry = this.live.get(id)
    if (!entry || entry.node.dataset.leaving) return
    entry.node.dataset.leaving = '1'
    clearTimeout(entry.timer)
    entry.node.classList.remove('in')
    // transitionend가 오지 않아도 (숨은 탭, 줄인 움직임) 반드시 치운다
    window.setTimeout(() => this.remove_(id), 360)
  }

  private remove_(id: number): void {
    const entry = this.live.get(id)
    if (!entry) return
    clearTimeout(entry.timer)
    entry.glass.destroy()
    entry.node.remove()
    this.live.delete(id)
  }
}

define('tobi-toaster', TobiToaster)

function toaster(): TobiToaster | null {
  if (typeof document === 'undefined' || typeof customElements === 'undefined') return null
  let host = document.querySelector<TobiToaster>('tobi-toaster')
  if (!host) {
    host = document.createElement('tobi-toaster') as TobiToaster
    document.body.appendChild(host)
  }
  return host
}

export interface ToastFn {
  (message: string | ToastOptions, options?: Omit<ToastOptions, 'title'>): number
  success(title: string, options?: Omit<ToastOptions, 'title' | 'type'>): number
  error(title: string, options?: Omit<ToastOptions, 'title' | 'type'>): number
  warning(title: string, options?: Omit<ToastOptions, 'title' | 'type'>): number
  dismiss(id?: number): void
}

const show = (options: ToastOptions): number => toaster()?.add(options) ?? 0

/**
 * 어디서든 토스트를 띄운다: `toast('Saved')`, `toast.success('Deployed', { description: '…' })`.
 * 서버에서는 아무 일도 하지 않고 0을 돌려준다.
 */
export const toast: ToastFn = Object.assign(
  (message: string | ToastOptions, options: Omit<ToastOptions, 'title'> = {}) =>
    show(typeof message === 'string' ? { ...options, title: message } : message),
  {
    success: (title: string, options: Omit<ToastOptions, 'title' | 'type'> = {}) => show({ ...options, title, type: 'success' }),
    error: (title: string, options: Omit<ToastOptions, 'title' | 'type'> = {}) => show({ ...options, title, type: 'error' }),
    warning: (title: string, options: Omit<ToastOptions, 'title' | 'type'> = {}) => show({ ...options, title, type: 'warning' }),
    dismiss: (id?: number) => {
      if (typeof document !== 'undefined') document.querySelectorAll<TobiToaster>('tobi-toaster').forEach((host) => host.dismiss(id))
    },
  },
)

// `data-toast="Saved"`: 누르면 토스트를 띄운다. `data-toast-type`(success|error|warning)과 `data-toast-description`을 더할 수 있다.
// 갈 곳이 없는 `#` 링크라면 페이지가 튀지 않게 기본 동작을 막는다.
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const source = e.target instanceof Element ? e.target.closest('[data-toast]') : null
    if (!source || e.defaultPrevented) return
    const href = source.getAttribute('href')
    if (href?.startsWith('#') && !(href.length > 1 && document.getElementById(href.slice(1)))) e.preventDefault()
    const type = source.getAttribute('data-toast-type')
    show({
      title: source.getAttribute('data-toast') || source.textContent?.trim() || 'Done',
      description: source.getAttribute('data-toast-description') ?? undefined,
      type: type === 'success' || type === 'error' || type === 'warning' ? type : 'default',
    })
  })
}

declare global {
  interface HTMLElementTagNameMap {
    'tobi-toaster': TobiToaster
  }
}
