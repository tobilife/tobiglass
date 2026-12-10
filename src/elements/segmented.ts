import { animate, prefersReducedMotion, Spring, SPRING_SNAPPY, SPRING_WOBBLY } from '../core/spring'
import { attachGlass, type GlassHandle } from '../dom/glass'
import { Base, defaultAttr, define, emit, internalsOf } from './shared'

const TEMPLATE = `<style>
:host{display:inline-flex;position:relative;box-sizing:border-box;padding:4px;border-radius:999px;background:var(--segmented-bg,rgb(120 120 128/.2));isolation:isolate;user-select:none;-webkit-user-select:none;vertical-align:middle;--_x:0px;--_w:0px;--_a:0}
:host([hidden]){display:none}
::slotted(*){appearance:none;border:0;margin:0;background:none;font:inherit;color:inherit;position:relative;z-index:1;padding:8px 18px;border-radius:999px;cursor:pointer;white-space:nowrap;-webkit-tap-highlight-color:transparent}
::slotted([disabled]){opacity:.4;cursor:not-allowed}
::slotted(:focus-visible){outline:2px solid var(--segmented-ring,Highlight);outline-offset:1px}
.lens{position:absolute;z-index:0;box-sizing:border-box;top:4px;bottom:4px;left:0;width:var(--_w);translate:var(--_x) 0;scale:calc(1 + var(--_a)*.1);border-radius:999px;pointer-events:none;--glass-tint:rgb(255 255 255/calc(.3 - var(--_a)*.22));--glass-shadow:0 1px 3px rgb(0 0 0/.16),0 4px 12px rgb(0 0 0/.12)}
.lens[hidden]{display:none}
@media (forced-colors:active){.lens{background:none!important;border:2px solid Highlight}}
</style><slot></slot><span class="lens" part="lens" hidden></span>`

const valueOf = (item: HTMLElement): string =>
  item.getAttribute('value') ?? item.dataset.value ?? (item.textContent ?? '').trim()

const disabledOf = (item: HTMLElement): boolean =>
  item.hasAttribute('disabled') || item.getAttribute('aria-disabled') === 'true'

/**
 * `<tobi-segmented>` — 하나를 고르는 세그먼트 컨트롤. 자식 `<button value="…">`이 선택지이고,
 * 선택은 유리 렌즈가 라벨 위를 건너가며 옮겨진다. 라디오 그룹으로 읽힌다: 탭 정지 하나, 화살표로 이동.
 * 속성: `value` `name` `disabled`. 이벤트: `change`.
 */
export class TobiSegmented extends Base {
  static formAssociated = true
  static observedAttributes = ['value', 'disabled']

  private internals: ElementInternals | null = null
  private lens: HTMLElement | null = null
  private glass: GlassHandle | null = null
  private x = new Spring(0, SPRING_WOBBLY)
  private w = new Spring(0, SPRING_SNAPPY)
  private active = new Spring(0, SPRING_SNAPPY)
  private placed = false
  private resize: ResizeObserver | null = null
  private abort: AbortController | null = null

  constructor() {
    super()
    this.internals = internalsOf(this)
    this.attachShadow({ mode: 'open' }).innerHTML = TEMPLATE
    this.lens = this.shadowRoot!.querySelector<HTMLElement>('.lens')
  }

  get items(): HTMLElement[] {
    return Array.from(this.children).filter((c): c is HTMLElement => c instanceof HTMLElement && !c.hasAttribute('slot'))
  }
  get value(): string {
    return this.getAttribute('value') ?? ''
  }
  set value(v: string) {
    this.setAttribute('value', v)
  }
  get disabled(): boolean {
    return this.hasAttribute('disabled')
  }
  set disabled(v: boolean) {
    this.toggleAttribute('disabled', Boolean(v))
  }
  get name(): string {
    return this.getAttribute('name') ?? ''
  }
  set name(v: string) {
    this.setAttribute('name', v)
  }
  get form(): HTMLFormElement | null {
    return this.internals?.form ?? null
  }

  connectedCallback(): void {
    defaultAttr(this, 'role', 'radiogroup')
    this.abort = new AbortController()
    const signal = this.abort.signal
    this.addEventListener('click', this.onClick, { signal })
    this.addEventListener('keydown', this.onKey, { signal })
    this.shadowRoot!.querySelector('slot')!.addEventListener('slotchange', () => this.sync(true), { signal })
    if (this.lens) this.glass = attachGlass(this.lens, { bevel: 12, depth: 22, blur: 0, saturate: 1.3, specular: 0.7, fallbackBlur: 0 })
    if (typeof ResizeObserver === 'function') {
      // 글꼴 로딩이나 레이아웃 변화로 자리가 바뀌면 렌즈를 그 자리로 옮긴다
      this.resize = new ResizeObserver(() => this.sync(true))
      this.resize.observe(this)
    }
    this.sync(true)
  }

  disconnectedCallback(): void {
    this.abort?.abort()
    this.abort = null
    this.resize?.disconnect()
    this.resize = null
    this.glass?.destroy()
    this.glass = null
  }

  attributeChangedCallback(): void {
    if (this.isConnected) this.sync(false)
  }

  formResetCallback(): void {
    const first = this.items.find((item) => !disabledOf(item))
    if (first) this.value = valueOf(first)
  }

  private selected(): HTMLElement | undefined {
    const items = this.items
    const value = this.value
    return items.find((item) => valueOf(item) === value) ?? items.find((item) => !disabledOf(item))
  }

  private sync(instant: boolean): void {
    const items = this.items
    const chosen = this.selected()
    for (const item of items) {
      const on = item === chosen
      defaultAttr(item, 'role', 'radio')
      if (item instanceof HTMLButtonElement && !item.hasAttribute('type')) item.type = 'button'
      item.setAttribute('aria-checked', String(on))
      // 탭 정지는 선택된 것 하나만
      item.tabIndex = on && !this.disabled ? 0 : -1
      if (this.disabled) item.setAttribute('aria-disabled', 'true')
      else if (!item.hasAttribute('disabled')) item.removeAttribute('aria-disabled')
    }
    this.internals?.setFormValue(chosen ? valueOf(chosen) : null)
    if (!this.lens) return
    if (!chosen || chosen.offsetWidth === 0) {
      this.lens.hidden = true
      this.placed = false
      return
    }
    this.lens.hidden = false
    this.x.target = chosen.offsetLeft
    this.w.target = chosen.offsetWidth
    if (instant || !this.placed || prefersReducedMotion()) {
      this.placed = true
      this.x.snap()
      this.w.snap()
      this.active.snap(0)
      this.paint()
    } else animate(this.tick)
  }

  private paint(): void {
    this.style.setProperty('--_x', `${this.x.value.toFixed(2)}px`)
    // 정수 px: 같은 너비의 유리 맵을 다시 쓴다
    this.style.setProperty('--_w', `${Math.max(0, Math.round(this.w.value))}px`)
    this.style.setProperty('--_a', Math.max(0, this.active.value).toFixed(4))
  }

  private tick = (dt: number): boolean => {
    const a = this.x.step(dt)
    const b = this.w.step(dt)
    this.active.target = Math.abs(this.x.target - this.x.value) > 3 ? 1 : 0
    const c = this.active.step(dt)
    this.paint()
    return a || b || c || this.active.target !== this.active.value
  }

  private choose(item: HTMLElement, focus: boolean): void {
    if (this.disabled || disabledOf(item)) return
    const next = valueOf(item)
    const previous = this.selected()
    const changed = !previous || valueOf(previous) !== next
    this.value = next
    if (focus) item.focus()
    if (changed) emit(this, 'change')
  }

  private onClick = (e: MouseEvent): void => {
    const item = this.items.find((candidate) => candidate.contains(e.target as Node))
    if (item) this.choose(item, false)
  }

  private onKey = (e: KeyboardEvent): void => {
    if (this.disabled) return
    const items = this.items.filter((item) => !disabledOf(item))
    if (!items.length) return
    const at = Math.max(0, items.indexOf(this.selected() as HTMLElement))
    const rtl = getComputedStyle(this).direction === 'rtl' ? -1 : 1
    let next: number
    switch (e.key) {
      case 'ArrowRight':
        next = at + rtl
        break
      case 'ArrowLeft':
        next = at - rtl
        break
      case 'ArrowDown':
        next = at + 1
        break
      case 'ArrowUp':
        next = at - 1
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = items.length - 1
        break
      default:
        return
    }
    e.preventDefault()
    const target = items[(next + items.length) % items.length]
    if (target) this.choose(target, true)
  }
}

define('tobi-segmented', TobiSegmented)

declare global {
  interface HTMLElementTagNameMap {
    'tobi-segmented': TobiSegmented
  }
}
