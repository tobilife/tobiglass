import { animate, prefersReducedMotion, Spring, SPRING_SNAPPY } from '../core/spring'
import { attachGlass, type GlassHandle } from '../dom/glass'
import { Base, defaultAttr, define, emit, internalsOf, THUMB_GLASS } from './shared'

const TEMPLATE = `<style>
:host{display:inline-block;position:relative;box-sizing:border-box;width:var(--switch-width,64px);height:var(--switch-height,28px);border-radius:999px;cursor:pointer;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;vertical-align:middle;--_p:0;--_a:0;--_thumb:calc(var(--switch-height,28px)*1.36)}
:host([hidden]){display:none}
:host([disabled]){opacity:.45;cursor:not-allowed}
:host(:focus-visible){outline:2px solid var(--switch-ring,Highlight);outline-offset:2px}
.track{position:absolute;inset:0;border-radius:inherit;background:color-mix(in srgb,var(--switch-on,#34c759) clamp(0%,calc(var(--_p)*100%),100%),var(--switch-off,rgb(120 120 128/.36)));box-shadow:inset 0 0 0 .5px rgb(0 0 0/.06)}
.thumb{position:absolute;box-sizing:border-box;top:2px;bottom:2px;width:var(--_thumb);left:calc(2px + var(--_p)*(100% - var(--_thumb) - 4px));border-radius:999px;scale:calc(1 + var(--_a)*.36);--glass-tint:rgb(255 255 255/calc(1 - var(--_a)*.94));--glass-shadow:0 1px 3px rgb(0 0 0/.22),0 4px 10px rgb(0 0 0/.14)}
@media (forced-colors:active){.track{border:1px solid CanvasText;background:Canvas}:host([checked]) .track{background:Highlight}.thumb{background:CanvasText!important}}
</style><span class="track" part="track"></span><span class="thumb" part="thumb"></span>`

/**
 * `<tobi-switch>` — 켜고 끄는 스위치. 손잡이는 쉬는 동안 흰 알약이고, 잡거나 움직이는 동안 맑은 유리로 부풀어 트랙을 굴절시킨다.
 * 폼에 참여한다 (`name`, `value`, `checked`, `disabled`). 키보드: Space / Enter. 이벤트: `input`, `change`.
 */
export class TobiSwitch extends Base {
  static formAssociated = true
  static observedAttributes = ['checked', 'disabled', 'value']

  private internals: ElementInternals | null = null
  private thumb: HTMLElement | null = null
  private glass: GlassHandle | null = null
  // 살짝만 넘쳤다 돌아온다: 스위치는 버튼보다 덜 출렁인다
  private pos = new Spring(0, { stiffness: 380, damping: 24, mass: 1 })
  private active = new Spring(0, SPRING_SNAPPY)
  private pointer = -1
  private startX = 0
  private startPos = 0
  private dragged = false
  private swallowClick = false
  /** 처음 연결됐을 때의 상태: 폼 reset이 돌아갈 곳. */
  private initial: boolean = false
  private seen = false
  private abort: AbortController | null = null

  constructor() {
    super()
    this.internals = internalsOf(this)
    this.attachShadow({ mode: 'open' }).innerHTML = TEMPLATE
    this.thumb = this.shadowRoot!.querySelector<HTMLElement>('.thumb')
  }

  get checked(): boolean {
    return this.hasAttribute('checked')
  }
  set checked(value: boolean) {
    this.toggleAttribute('checked', Boolean(value))
  }
  get disabled(): boolean {
    return this.hasAttribute('disabled')
  }
  set disabled(value: boolean) {
    this.toggleAttribute('disabled', Boolean(value))
  }
  get name(): string {
    return this.getAttribute('name') ?? ''
  }
  set name(value: string) {
    this.setAttribute('name', value)
  }
  get value(): string {
    return this.getAttribute('value') ?? 'on'
  }
  set value(value: string) {
    this.setAttribute('value', value)
  }
  get form(): HTMLFormElement | null {
    return this.internals?.form ?? null
  }

  connectedCallback(): void {
    defaultAttr(this, 'role', 'switch')
    if (!this.seen) {
      this.seen = true
      this.initial = this.checked
    }
    this.sync(true)
    if (this.thumb) this.glass = attachGlass(this.thumb, THUMB_GLASS)
    this.abort = new AbortController()
    const signal = this.abort.signal
    this.addEventListener('click', this.onClick, { signal })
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

  attributeChangedCallback(): void {
    this.sync(false)
  }

  formResetCallback(): void {
    this.checked = this.initial
  }

  formDisabledCallback(disabled: boolean): void {
    this.toggleAttribute('data-form-disabled', disabled)
    this.sync(false)
  }

  private get blocked(): boolean {
    return this.disabled || this.hasAttribute('data-form-disabled')
  }

  private sync(instant: boolean): void {
    const on = this.checked
    this.setAttribute('aria-checked', String(on))
    if (this.blocked) {
      this.setAttribute('aria-disabled', 'true')
      this.removeAttribute('tabindex')
    } else {
      this.removeAttribute('aria-disabled')
      defaultAttr(this, 'tabindex', '0')
    }
    this.internals?.setFormValue(on ? this.value : null)
    if (this.pointer < 0 || !this.dragged) this.pos.target = on ? 1 : 0
    if (instant || prefersReducedMotion()) {
      this.pos.snap()
      this.active.snap(0)
      this.paint()
    } else animate(this.tick)
  }

  private paint(): void {
    this.style.setProperty('--_p', this.pos.value.toFixed(4))
    this.style.setProperty('--_a', Math.max(0, this.active.value).toFixed(4))
  }

  private tick = (dt: number): boolean => {
    const moving = this.pos.step(dt)
    // 잡고 있거나 아직 가는 중이면 유리로 부푼다
    this.active.target = this.pointer >= 0 || Math.abs(this.pos.target - this.pos.value) > 0.06 ? 1 : 0
    const swelling = this.active.step(dt)
    this.paint()
    return moving || swelling || this.active.target !== this.active.value
  }

  private commit(next: boolean): void {
    if (next === this.checked) {
      this.pos.target = next ? 1 : 0
      animate(this.tick)
      return
    }
    this.checked = next
    emit(this, 'input')
    emit(this, 'change')
  }

  private onClick = (): void => {
    if (this.swallowClick) {
      this.swallowClick = false
      return
    }
    if (!this.blocked) this.commit(!this.checked)
  }

  private onKey = (e: KeyboardEvent): void => {
    if (this.blocked || (e.key !== ' ' && e.key !== 'Enter')) return
    e.preventDefault()
    this.commit(!this.checked)
  }

  private onDown = (e: PointerEvent): void => {
    if (this.blocked || e.button !== 0) return
    this.pointer = e.pointerId
    this.startX = e.clientX
    this.startPos = this.pos.value
    this.dragged = false
    this.swallowClick = false
    this.setPointerCapture?.(e.pointerId)
    animate(this.tick)
  }

  private onMove = (e: PointerEvent): void => {
    if (e.pointerId !== this.pointer) return
    const delta = e.clientX - this.startX
    if (!this.dragged && Math.abs(delta) < 4) return
    this.dragged = true
    const travel = Math.max(1, this.offsetWidth - (this.thumb?.offsetWidth ?? 0) - 4)
    const rtl = getComputedStyle(this).direction === 'rtl' ? -1 : 1
    // 끝을 넘으면 고무줄처럼 조금만 따라간다
    const raw = this.startPos + (delta * rtl) / travel
    const over = raw < 0 ? raw : raw > 1 ? raw - 1 : 0
    this.pos.target = Math.min(1, Math.max(0, raw)) + over * 0.15
    animate(this.tick)
  }

  private onUp = (e: PointerEvent): void => {
    if (e.pointerId !== this.pointer) return
    this.pointer = -1
    if (this.dragged) {
      // 끌어서 놓았다: 뒤따르는 click은 무시하고 놓은 자리로 정한다
      this.swallowClick = e.type === 'pointerup'
      this.dragged = false
      if (e.type === 'pointerup') this.commit(this.pos.target > 0.5)
      else this.pos.target = this.checked ? 1 : 0
    }
    animate(this.tick)
  }
}

define('tobi-switch', TobiSwitch)

declare global {
  interface HTMLElementTagNameMap {
    'tobi-switch': TobiSwitch
  }
}
