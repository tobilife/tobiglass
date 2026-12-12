import { attachGlass, type GlassHandle } from '../dom/glass'
import { shadowCss } from '../dom/skins/css'
import { RADIO_CSS, RADIO_GLASS, RADIO_GROUP_CSS, RADIO_OFF_CSS } from '../dom/skins/radio'
import { FormControl, modified, takeProperties, valueOf } from './control'
import { stepIndex } from './roving'
import { Base, defaultAttr, emit } from './shared'
import { adoptTokens, rootOf } from './sheet'

const RADIO_TEMPLATE = `<style>${shadowCss(RADIO_CSS + RADIO_OFF_CSS)}</style><span class="box" part="box"></span><slot></slot>`
const GROUP_TEMPLATE = `<style>${shadowCss(RADIO_GROUP_CSS)}</style><slot></slot>`

/** 묶음 안의 라디오만 (안에 다른 묶음이 있으면 그쪽 것은 뺀다). 아직 정의되지 않은 요소도 속성만 읽는다. */
const radiosOf = (group: HTMLElement): HTMLElement[] =>
  Array.from(group.querySelectorAll<HTMLElement>('tobi-radio')).filter((radio) => radio.closest('tobi-radio-group') === group)

/**
 * `<tobi-radio>` — 묶음 안의 선택지 하나. 둥근 유리 안에 점이 차오르고, 안의 내용이 라벨이다 (글, `<strong>`과 `<small>` 같은 카드 내용).
 * 상태는 `<tobi-radio-group>`이 정한다: `checked` 속성은 지금 골랐는지를 비춘다. 속성: `value` `checked` `disabled`. 유리 동그라미는 `::part(box)`.
 */
export class TobiRadio extends Base {
  static observedAttributes = ['value', 'disabled']

  private glass: GlassHandle | null = null
  private group: TobiRadioGroup | null = null
  private restore = takeProperties(this, ['value', 'disabled', 'checked'])

  constructor() {
    super()
    this.attachShadow({ mode: 'open' }).innerHTML = RADIO_TEMPLATE
  }

  get value(): string {
    return valueOf(this)
  }
  set value(v: string) {
    this.setAttribute('value', v)
  }
  get checked(): boolean {
    return this.hasAttribute('checked')
  }
  /** 묶음 안에서는 묶음의 값을 바꾼다 (이벤트는 없다: 네이티브 라디오의 `checked`와 같다). */
  set checked(v: boolean) {
    const group = this.closest('tobi-radio-group') as Partial<TobiRadioGroup> | null
    if (!group || !('value' in group)) this.toggleAttribute('checked', Boolean(v))
    else if (v) group.value = this.value
    else if (this.checked) group.value = ''
  }
  get disabled(): boolean {
    return this.hasAttribute('disabled')
  }
  set disabled(v: boolean) {
    this.toggleAttribute('disabled', Boolean(v))
  }

  connectedCallback(): void {
    defaultAttr(this, 'role', 'radio')
    adoptTokens(this)
    const box = this.shadowRoot!.querySelector<HTMLElement>('.box')
    if (box) this.glass = attachGlass(box, RADIO_GLASS)
    this.group = this.closest('tobi-radio-group')
    const group = this.group as Partial<TobiRadioGroup> | null
    if (this.hasAttribute('checked')) group?.adopt?.(this)
    // 마크업의 `checked`를 기본 선택으로 읽은 뒤에 스크립트의 값을 넣는다
    this.restore()
    this.notify()
  }

  disconnectedCallback(): void {
    this.glass?.destroy()
    this.glass = null
    this.notify()
    this.group = null
  }

  attributeChangedCallback(): void {
    if (this.isConnected) this.notify()
  }

  /** 묶음에 다시 칠하라고 알린다. 묶음이 아직 정의 전이면 묶음의 연결이 어차피 다 칠한다. */
  private notify(): void {
    ;(this.group as Partial<TobiRadioGroup> | null)?.refresh?.()
  }
}

/**
 * `<tobi-radio-group>` — 하나를 고르는 라디오 묶음. 안의 `<tobi-radio value="…">`이 선택지이고 어디에 있어도 된다 (카드, 격자 안).
 * 탭 정지는 하나(고른 것, 없으면 첫째), 화살표가 옮기며 고르고(오른쪽에서 왼쪽 쓰기에서는 좌우가 뒤집힌다) 끝에서 돈다, Space는 초점 받은 것을 고른다.
 * 폼에 참여한다: `name`, `value`, `required`, `disabled`, 꺼진 `<fieldset>`, reset, 검사(`checkValidity()` …).
 * 속성: `value` `name` `required` `disabled` `orientation`(`horizontal`이면 가로로 흐른다). 이벤트: `input`, `change`.
 * 이름은 `aria-label`이나 `aria-labelledby`, `<label for>`로 준다.
 */
export class TobiRadioGroup extends FormControl {
  static observedAttributes = ['value', 'disabled', 'required', 'orientation']

  private initial = ''
  private seen = false
  private queued = false
  /** 사용자가 고른 적이 있다: 그 뒤로는 늦게 온 `checked`가 reset 값을 바꾸지 않는다. */
  private touched = false
  private abort: AbortController | null = null
  private restore = takeProperties(this, ['value', 'name', 'disabled', 'required', 'orientation'])

  constructor() {
    super()
    this.attachShadow({ mode: 'open' }).innerHTML = GROUP_TEMPLATE
  }

  /** 묶음의 라디오들, 문서 순서. */
  get radios(): TobiRadio[] {
    return radiosOf(this) as TobiRadio[]
  }
  /** 고른 값. 없으면 빈 글. 바꾸면 그 값의 라디오가 골라진다 (이벤트는 없다). */
  get value(): string {
    return this.getAttribute('value') ?? ''
  }
  set value(v: string) {
    this.setAttribute('value', String(v ?? ''))
  }
  get orientation(): 'vertical' | 'horizontal' {
    return this.getAttribute('orientation') === 'horizontal' ? 'horizontal' : 'vertical'
  }
  set orientation(v: 'vertical' | 'horizontal') {
    this.setAttribute('orientation', v)
  }

  connectedCallback(): void {
    defaultAttr(this, 'role', 'radiogroup')
    adoptTokens(this)
    if (!this.seen) {
      this.seen = true
      // 처음 값: `value` 속성, 없으면 `checked`를 단 라디오
      if (!this.hasAttribute('value')) {
        const preset = radiosOf(this).find((radio) => radio.hasAttribute('checked'))
        if (preset) this.setAttribute('value', valueOf(preset))
      }
      this.initial = this.value
    }
    // 정의 전에 스크립트가 넣은 값: 지금 값이 되지만 reset이 돌아갈 값은 마크업의 것이다 (네이티브와 같다)
    this.restore()
    this.abort = new AbortController()
    const signal = this.abort.signal
    this.addEventListener('click', this.onClick, { signal })
    this.addEventListener('keydown', this.onKey, { signal })
    this.update()
  }

  disconnectedCallback(): void {
    this.abort?.abort()
    this.abort = null
  }

  attributeChangedCallback(): void {
    // 정의되는 순간(연결 전)에는 칠하지 않는다: 처음 값을 `checked` 라디오에서 읽기 전에 그것을 지우게 된다
    if (this.seen && this.isConnected) this.update()
  }

  formResetCallback(): void {
    this.touched = false
    this.value = this.initial
  }

  formStateRestoreCallback(state: unknown): void {
    if (typeof state === 'string') this.value = state
  }

  /**
   * `checked`를 단 라디오가 늦게 들어왔다 (파서가 자식을 묶음보다 나중에 넣는 경우, 스크립트가 그린 묶음).
   * 아직 고른 것이 없으면 그것을 고르고, 사용자가 고른 적이 없으면 reset 값으로도 삼는다: 네이티브의 기본 선택과 같다.
   */
  adopt(radio: HTMLElement): void {
    if (this.value) return
    this.value = valueOf(radio)
    if (!this.touched) this.initial = this.value
  }

  /** 라디오가 들고 나거나 바뀌었다: 이번 작업이 끝날 때 한 번 다시 칠한다. */
  refresh(): void {
    if (this.queued) return
    this.queued = true
    queueMicrotask(() => {
      this.queued = false
      if (this.isConnected) this.update()
    })
  }

  private chosen(radios: HTMLElement[]): HTMLElement | undefined {
    const value = this.value
    return value === '' ? undefined : radios.find((radio) => valueOf(radio) === value)
  }

  /** 탭 정지: 고른 것, 없으면 고를 수 있는 첫째 (WAI-ARIA 라디오 묶음). */
  private stop(radios: HTMLElement[]): HTMLElement | undefined {
    const chosen = this.chosen(radios)
    return chosen && !chosen.hasAttribute('disabled') ? chosen : radios.find((radio) => !radio.hasAttribute('disabled'))
  }

  protected override update(): void {
    const radios = radiosOf(this)
    const chosen = this.chosen(radios)
    const stop = this.stop(radios)
    const blocked = this.blocked
    if (this.orientation === 'horizontal') this.setAttribute('aria-orientation', 'horizontal')
    else this.removeAttribute('aria-orientation')
    if (blocked) this.setAttribute('aria-disabled', 'true')
    else this.removeAttribute('aria-disabled')
    for (const radio of radios) {
      const on = radio === chosen
      defaultAttr(radio, 'role', 'radio')
      radio.toggleAttribute('checked', on)
      radio.setAttribute('aria-checked', String(on))
      // 묶음이 꺼지면 라디오는 aria-disabled로만 꺼진다: 자기 disabled 속성은 페이지의 것이라 건드리지 않는다
      const off = blocked || radio.hasAttribute('disabled')
      if (off) radio.setAttribute('aria-disabled', 'true')
      else radio.removeAttribute('aria-disabled')
      // 꺼진 라디오는 네이티브처럼 초점을 받지 않는다 (누르기로도)
      if (off) radio.removeAttribute('tabindex')
      else radio.tabIndex = radio === stop ? 0 : -1
    }
    this.internals?.setFormValue(chosen ? valueOf(chosen) : null, this.value)
    this.validate(!chosen, stop)
  }

  private choose(radio: HTMLElement, focus: boolean): void {
    if (this.blocked || radio.hasAttribute('disabled')) return
    const next = valueOf(radio)
    const changed = this.chosen(radiosOf(this)) !== radio
    this.value = next
    // 누른 라디오도 초점을 받게 한다 (엔진마다 다르다): 화살표가 거기서 이어 간다
    if (focus && rootOf(this).activeElement !== radio) radio.focus({ preventScroll: true })
    if (changed) {
      this.touched = true
      emit(this, 'input')
      emit(this, 'change')
    }
  }

  private radioAt(target: EventTarget | null): HTMLElement | null {
    const radio = target instanceof Element ? target.closest<HTMLElement>('tobi-radio') : null
    return radio && radio.closest('tobi-radio-group') === this ? radio : null
  }

  private onClick = (e: MouseEvent): void => {
    const radio = this.radioAt(e.target)
    if (radio) return this.choose(radio, true)
    // `<label for>`가 묶음을 누르면 탭 정지로 초점을 보낸다 (네이티브 라벨처럼)
    if (e.target === this && !this.blocked) this.stop(radiosOf(this))?.focus()
  }

  private onKey = (e: KeyboardEvent): void => {
    const current = this.radioAt(e.target)
    if (!current || this.blocked || modified(e)) return
    if (e.key === ' ') {
      e.preventDefault()
      this.choose(current, false)
      return
    }
    const enabled = radiosOf(this).filter((radio) => !radio.hasAttribute('disabled'))
    const at = enabled.indexOf(current)
    // 라디오 묶음에는 Home·End가 없다 (네이티브와 WAI-ARIA 모두)
    const next = stepIndex(e.key, at, enabled.length, { rtl: getComputedStyle(this).direction === 'rtl', ends: false })
    if (next < 0) return
    e.preventDefault()
    const target = enabled[next]
    if (target) this.choose(target, true)
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'tobi-radio-group': TobiRadioGroup
    'tobi-radio': TobiRadio
  }
}
