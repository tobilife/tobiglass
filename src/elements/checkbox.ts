import { attachGlass, type GlassHandle } from '../dom/glass'
import { Base, defaultAttr, define, emit, internalsOf } from './shared'

const TEMPLATE = `<style>
:host{display:inline-block;position:relative;box-sizing:border-box;width:var(--checkbox-size,24px);height:var(--checkbox-size,24px);cursor:pointer;vertical-align:middle;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;border-radius:var(--checkbox-radius,8px)}
:host([hidden]){display:none}
:host([disabled]){opacity:.45;cursor:not-allowed}
:host(:focus-visible){outline:2px solid var(--checkbox-ring,Highlight);outline-offset:2px}
.box{position:absolute;inset:0;border-radius:inherit;transition:scale .18s cubic-bezier(.3,1.6,.5,1);--glass-tint:var(--checkbox-off,rgb(255 255 255/.16));--glass-shadow:inset 0 0 0 1px rgb(255 255 255/.28),0 1px 3px rgb(0 0 0/.18)}
:host(:active:not([disabled])) .box{scale:.9}
:host([checked]) .box,:host([indeterminate]) .box{--glass-tint:var(--checkbox-on,#0a84ff)}
svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;fill:none;stroke:var(--checkbox-mark,#fff);stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
path{stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset .22s ease-out}
:host([checked]:not([indeterminate])) .check,:host([indeterminate]) .dash{stroke-dashoffset:0}
@media (prefers-reduced-motion:reduce){.box,path{transition:none}}
@media (forced-colors:active){.box{background:Canvas!important;border:1px solid CanvasText}:host([checked]) .box,:host([indeterminate]) .box{background:Highlight!important}svg{stroke:HighlightText}}
</style><span class="box" part="box"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path class="check" pathLength="1" d="M6.5 12.5l3.6 3.6 7.4-8"/><path class="dash" pathLength="1" d="M7 12h10"/></svg>`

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
    if (box) this.glass = attachGlass(box, { bevel: 6, depth: 10, blur: 2, specular: 0.5, fallbackBlur: 4 })
    this.abort = new AbortController()
    const signal = this.abort.signal
    this.addEventListener('click', this.toggle, { signal })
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
