import { shadowCss } from '../dom/skins/css'
import { SWITCH_CSS } from '../dom/skins/switch'
import { thumbSkin, type ThumbSkin } from '../dom/skins/thumb'
import { Base, clickEcho, defaultAttr, define, emit, internalsOf } from './shared'

const TEMPLATE = `<style>${shadowCss(SWITCH_CSS)}</style><span class="track" part="track"></span><span class="thumb" part="thumb"></span>`

/**
 * `<tobi-switch>` — 켜고 끄는 스위치. 손잡이는 쉬는 동안 흰 알약이고, 잡거나 움직이는 동안 맑은 유리로 부풀어 트랙을 굴절시킨다.
 * 폼에 참여한다 (`name`, `value`, `checked`, `disabled`). 키보드: Space / Enter. 이벤트: `input`, `change`.
 */
export class TobiSwitch extends Base {
  static formAssociated = true
  static observedAttributes = ['checked', 'disabled', 'value']

  private internals: ElementInternals | null = null
  private thumb: HTMLElement | null = null
  private skin: ThumbSkin | null = null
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
    // 살짝만 넘쳤다 돌아온다: 스위치는 버튼보다 덜 출렁인다. 끝까지 가는 동안에도 부푼다
    this.skin = thumbSkin(this, this.thumb, { property: '--_p', spring: { stiffness: 380, damping: 24, mass: 1 }, swellGap: 0.06 })
    this.sync(true)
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
    this.skin?.destroy()
    this.skin = null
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
    // 끄는 중에는 손가락이 위치를 정한다
    if (this.pointer < 0 || !this.dragged) this.skin?.to(on ? 1 : 0, instant)
  }

  private commit(next: boolean): void {
    if (next === this.checked) {
      this.skin?.to(next ? 1 : 0)
      return
    }
    this.checked = next
    emit(this, 'input')
    emit(this, 'change')
  }

  private echo = clickEcho()

  private onClick = (e: MouseEvent): void => {
    if (this.echo(e)) return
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
    this.startPos = this.skin?.value ?? (this.checked ? 1 : 0)
    this.dragged = false
    this.swallowClick = false
    this.setPointerCapture?.(e.pointerId)
    this.skin?.hold(true)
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
    this.skin?.to(Math.min(1, Math.max(0, raw)) + over * 0.15)
  }

  private onUp = (e: PointerEvent): void => {
    if (e.pointerId !== this.pointer) return
    this.pointer = -1
    this.skin?.hold(false)
    if (this.dragged) {
      // 끌어서 놓았다: 뒤따르는 click은 무시하고 놓은 자리로 정한다
      this.swallowClick = e.type === 'pointerup'
      this.dragged = false
      if (e.type === 'pointerup') this.commit((this.skin?.target ?? 0) > 0.5)
      else this.skin?.to(this.checked ? 1 : 0)
    }
  }
}

define('tobi-switch', TobiSwitch)

declare global {
  interface HTMLElementTagNameMap {
    'tobi-switch': TobiSwitch
  }
}
