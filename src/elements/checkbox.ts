import { attachGlass, type GlassHandle } from '../dom/glass'
import { CHECKBOX_CSS, CHECKBOX_GLASS, CHECKBOX_MARK } from '../dom/skins/checkbox'
import { shadowCss } from '../dom/skins/css'
import { Base, clickEcho, defaultAttr, define, emit, internalsOf } from './shared'

const TEMPLATE = `<style>${shadowCss(CHECKBOX_CSS)}</style><span class="box" part="box"></span>${CHECKBOX_MARK}`

/**
 * `<tobi-checkbox>` — 유리 뚜껑 아래의 체크박스.
 * 속성: `checked` `indeterminate` `disabled` `name` `value`. 키보드: Space. 이벤트: `input`, `change`.
 */
export class TobiCheckbox extends Base {
  static formAssociated = true
  static observedAttributes = ['checked', 'indeterminate', 'disabled', 'value']

  private internals: ElementInternals | null = null
  private glass: GlassHandle | null = null
  private initial = false
  private seen = false
  private abort: AbortController | null = null

  constructor() {
    super()
    this.internals = internalsOf(this)
    this.attachShadow({ mode: 'open' }).innerHTML = TEMPLATE
  }

  get checked(): boolean {
    return this.hasAttribute('checked')
  }
  set checked(v: boolean) {
    this.toggleAttribute('checked', Boolean(v))
  }
  get indeterminate(): boolean {
    return this.hasAttribute('indeterminate')
  }
  set indeterminate(v: boolean) {
    this.toggleAttribute('indeterminate', Boolean(v))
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
  get value(): string {
    return this.getAttribute('value') ?? 'on'
  }
  set value(v: string) {
    this.setAttribute('value', v)
  }
  get form(): HTMLFormElement | null {
    return this.internals?.form ?? null
  }

  connectedCallback(): void {
    defaultAttr(this, 'role', 'checkbox')
    if (!this.seen) {
      this.seen = true
      this.initial = this.checked
    }
    this.sync()
    const box = this.shadowRoot!.querySelector<HTMLElement>('.box')
    if (box) this.glass = attachGlass(box, CHECKBOX_GLASS)
    this.abort = new AbortController()
    const signal = this.abort.signal
    const echo = clickEcho()
    this.addEventListener('click', (e) => echo(e) || this.toggle(), { signal })
    this.addEventListener(
      'keydown',
      (e) => {
        if (e.key !== ' ') return
        e.preventDefault()
        this.toggle()
      },
      { signal },
    )
  }

  disconnectedCallback(): void {
    this.abort?.abort()
    this.abort = null
    this.glass?.destroy()
    this.glass = null
  }

  attributeChangedCallback(): void {
    this.sync()
  }

  formResetCallback(): void {
    this.indeterminate = false
    this.checked = this.initial
  }

  formDisabledCallback(disabled: boolean): void {
    this.toggleAttribute('data-form-disabled', disabled)
    this.sync()
  }

  private get blocked(): boolean {
    return this.disabled || this.hasAttribute('data-form-disabled')
  }

  private sync(): void {
    this.setAttribute('aria-checked', this.indeterminate ? 'mixed' : String(this.checked))
    if (this.blocked) {
      this.setAttribute('aria-disabled', 'true')
      this.removeAttribute('tabindex')
    } else {
      this.removeAttribute('aria-disabled')
      defaultAttr(this, 'tabindex', '0')
    }
    this.internals?.setFormValue(this.checked ? this.value : null)
  }

  private toggle = (): void => {
    if (this.blocked) return
    // 네이티브와 같다: 사용자가 누르면 '일부 선택'은 풀린다
    this.indeterminate = false
    this.checked = !this.checked
    emit(this, 'input')
    emit(this, 'change')
  }
}

define('tobi-checkbox', TobiCheckbox)

declare global {
  interface HTMLElementTagNameMap {
    'tobi-checkbox': TobiCheckbox
  }
}
