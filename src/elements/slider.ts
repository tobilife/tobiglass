import { clamp } from '../core/math'
import { animate, prefersReducedMotion, Spring, SPRING_SNAPPY } from '../core/spring'
import { attachGlass, type GlassHandle } from '../dom/glass'
import { Base, defaultAttr, define, emit, internalsOf, THUMB_GLASS } from './shared'

const TEMPLATE = `<style>
:host{display:inline-block;position:relative;box-sizing:border-box;width:var(--slider-width,220px);height:28px;cursor:pointer;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;vertical-align:middle;border-radius:999px;--_f:0;--_a:0;--_thumb:38px}
:host([hidden]){display:none}
:host([disabled]){opacity:.45;cursor:not-allowed}
:host(:focus-visible){outline:2px solid var(--slider-ring,Highlight);outline-offset:4px}
.rail{position:absolute;left:0;right:0;top:50%;height:6px;margin-top:-3px;border-radius:999px;background:var(--slider-rail,rgb(120 120 128/.3));overflow:hidden}
.fill{position:absolute;inset:0 auto 0 0;width:calc(var(--_f)*(100% - var(--_thumb)) + var(--_thumb)/2);background:var(--slider-fill,#0a84ff)}
:host(:dir(rtl)) .fill{inset:0 0 0 auto}
.thumb{position:absolute;box-sizing:border-box;top:2px;bottom:2px;width:var(--_thumb);inset-inline-start:calc(var(--_f)*(100% - var(--_thumb)));border-radius:999px;scale:calc(1 + var(--_a)*.34);--glass-tint:rgb(255 255 255/calc(1 - var(--_a)*.94));--glass-shadow:0 1px 3px rgb(0 0 0/.22),0 4px 10px rgb(0 0 0/.14)}
@media (forced-colors:active){.rail{border:1px solid CanvasText}.fill{background:Highlight}.thumb{background:CanvasText!important}}
</style><span class="rail" part="rail"><span class="fill" part="fill"></span></span><span class="thumb" part="thumb"></span>`

const num = (raw: string | null, fallback: number): number => {
  if (raw === null || raw.trim() === '') return fallback
  const n = Number(raw)
  return Number.isFinite(n) ? n : fallback
}

const decimals = (n: number): number => {
  const text = String(n)
  const at = text.indexOf('.')
  return at < 0 ? 0 : text.length - at - 1
}

/**
 * `<tobi-slider>` — 범위 슬라이더. 손잡이를 잡으면 맑은 유리 렌즈로 부풀어 레일을 굴절시킨다.
 * 속성: `min`(0) `max`(100) `step`(1) `value` `name` `disabled`. 키보드: 화살표, PageUp/PageDown, Home/End.
 * 이벤트: 움직이는 동안 `input`, 놓을 때 `change`.
 */
export class TobiSlider extends Base {
  static formAssociated = true
  static observedAttributes = ['min', 'max', 'step', 'value', 'disabled']

  private internals: ElementInternals | null = null
  private thumb: HTMLElement | null = null
  private glass: GlassHandle | null = null
  private frac = new Spring(0, SPRING_SNAPPY)
  private active = new Spring(0, SPRING_SNAPPY)
  private current = 0
  private atGrab = 0
  private pointer = -1
  private ready = false
  private abort: AbortController | null = null

  constructor() {
    super()
    this.internals = internalsOf(this)
    this.attachShadow({ mode: 'open' }).innerHTML = TEMPLATE
    this.thumb = this.shadowRoot!.querySelector<HTMLElement>('.thumb')
  }

  get min(): number {
    return num(this.getAttribute('min'), 0)
  }
  set min(v: number) {
    this.setAttribute('min', String(v))
  }
  get max(): number {
    const max = num(this.getAttribute('max'), 100)
    return max > this.min ? max : this.min
  }
  set max(v: number) {
    this.setAttribute('max', String(v))
  }
  get step(): number {
    const step = num(this.getAttribute('step'), 1)
    return step > 0 ? step : 1
  }
  set step(v: number) {
    this.setAttribute('step', String(v))
  }
  get value(): number {
    return this.current
  }
  set value(v: number) {
    this.set(Number(v), false)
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
    defaultAttr(this, 'role', 'slider')
    this.ready = true
    this.current = this.snap(num(this.getAttribute('value'), (this.min + this.max) / 2))
    this.sync(true)
    if (this.thumb) this.glass = attachGlass(this.thumb, THUMB_GLASS)
    this.abort = new AbortController()
    const signal = this.abort.signal
    this.addEventListener('keydown', this.onKey, { signal })
    this.addEventListener('pointerdown', this.onDown, { signal })
    this.addEventListener('pointermove', this.onMove, { signal })
    this.addEventListener('pointerup', this.onUp, { signal })
    this.addEventListener('pointercancel', this.onUp, { signal })
  }

  disconnectedCallback(): void {
    this.abort?.abort()
    this.abort = null
    this.glass?.destroy()
    this.glass = null
  }

  attributeChangedCallback(name: string, _old: string | null, next: string | null): void {
    if (!this.ready) return
    this.current = this.snap(name === 'value' ? num(next, this.current) : this.current)
    this.sync(false)
  }

  formResetCallback(): void {
    this.set(num(this.getAttribute('value'), (this.min + this.max) / 2), false)
  }

  formDisabledCallback(disabled: boolean): void {
    this.toggleAttribute('data-form-disabled', disabled)
    this.sync(false)
  }

  private get blocked(): boolean {
    return this.disabled || this.hasAttribute('data-form-disabled')
  }

  /** 범위에 가두고 step에 맞춘다. 부동소수 꼬리를 step의 자릿수로 잘라 낸다. */
  private snap(v: number): number {
    const { min, max, step } = this
    if (!Number.isFinite(v)) return min
    const stepped = min + Math.round((clamp(v, min, max) - min) / step) * step
    return Number(clamp(stepped, min, max).toFixed(Math.max(decimals(step), decimals(min))))
  }

  /** 값이 실제로 바뀌었으면 true. */
  private set(v: number, notify: boolean): boolean {
    const next = this.snap(v)
    if (next === this.current) return false
    this.current = next
    this.sync(false)
    if (notify) emit(this, 'input')
    return true
  }

  private sync(instant: boolean): void {
    const { min, max } = this
    this.setAttribute('aria-valuemin', String(min))
    this.setAttribute('aria-valuemax', String(max))
    this.setAttribute('aria-valuenow', String(this.current))
    if (this.blocked) {
      this.setAttribute('aria-disabled', 'true')
      this.removeAttribute('tabindex')
    } else {
      this.removeAttribute('aria-disabled')
      defaultAttr(this, 'tabindex', '0')
    }
    this.internals?.setFormValue(String(this.current))
    this.frac.target = max > min ? (this.current - min) / (max - min) : 0
    if (instant || prefersReducedMotion()) {
      this.frac.snap()
      this.active.snap(0)
      this.paint()
    } else animate(this.tick)
  }

  private paint(): void {
    this.style.setProperty('--_f', clamp(this.frac.value, 0, 1).toFixed(4))
    this.style.setProperty('--_a', Math.max(0, this.active.value).toFixed(4))
  }

  private tick = (dt: number): boolean => {
    const moving = this.frac.step(dt)
    this.active.target = this.pointer >= 0 ? 1 : 0
    const swelling = this.active.step(dt)
    this.paint()
    return moving || swelling || this.active.target !== this.active.value
  }

  private onKey = (e: KeyboardEvent): void => {
    if (this.blocked) return
    const { min, max, step } = this
    const page = Math.max(step, (max - min) / 10)
    const rtl = getComputedStyle(this).direction === 'rtl' ? -1 : 1
    let next: number
    switch (e.key) {
      case 'ArrowRight':
        next = this.current + step * rtl
        break
      case 'ArrowLeft':
        next = this.current - step * rtl
        break
      case 'ArrowUp':
        next = this.current + step
        break
      case 'ArrowDown':
        next = this.current - step
        break
      case 'PageUp':
        next = this.current + page
        break
      case 'PageDown':
        next = this.current - page
        break
      case 'Home':
        next = min
        break
      case 'End':
        next = max
        break
      default:
        return
    }
    e.preventDefault()
    if (this.set(next, true)) emit(this, 'change')
  }

  private valueAt(clientX: number): number {
    const rect = this.getBoundingClientRect()
    const thumb = this.thumb?.offsetWidth ?? 0
    const span = Math.max(1, rect.width - thumb)
    let f = clamp((clientX - rect.left - thumb / 2) / span, 0, 1)
    if (getComputedStyle(this).direction === 'rtl') f = 1 - f
    return this.min + f * (this.max - this.min)
  }

  private onDown = (e: PointerEvent): void => {
    if (this.blocked || e.button !== 0) return
    this.pointer = e.pointerId
    this.atGrab = this.current
    this.setPointerCapture?.(e.pointerId)
    this.focus({ preventScroll: true })
    this.set(this.valueAt(e.clientX), true)
    animate(this.tick)
  }

  private onMove = (e: PointerEvent): void => {
    if (e.pointerId !== this.pointer) return
    this.set(this.valueAt(e.clientX), true)
  }

  private onUp = (e: PointerEvent): void => {
    if (e.pointerId !== this.pointer) return
    this.pointer = -1
    if (this.current !== this.atGrab) emit(this, 'change')
    animate(this.tick)
  }
}

define('tobi-slider', TobiSlider)

declare global {
  interface HTMLElementTagNameMap {
    'tobi-slider': TobiSlider
  }
}
