import { attachGlass, type GlassHandle } from '../dom/glass'
import { DIALOG_AWAY, DIALOG_BOX, DIALOG_MOVE, DIALOG_SCRIM } from '../dom/skins/dialog'
import { Base, define } from './shared'

const TEMPLATE = `<style>
:host{display:contents}
dialog{${DIALOG_BOX};margin:auto;color:inherit;font:inherit;--glass-tint:var(--dialog-tint,rgb(30 30 40/.5));${DIALOG_AWAY};transition:${DIALOG_MOVE},overlay .22s allow-discrete,display .22s allow-discrete}
dialog[open]{opacity:1;scale:1;translate:0 0}
@starting-style{dialog[open]{${DIALOG_AWAY}}}
dialog::backdrop{background:${DIALOG_SCRIM};opacity:0;transition:opacity .22s ease-out,overlay .22s allow-discrete,display .22s allow-discrete}
dialog[open]::backdrop{opacity:1}
@starting-style{dialog[open]::backdrop{opacity:0}}
dialog:focus-visible{outline:none}
@media (prefers-reduced-motion:reduce){dialog,dialog::backdrop{transition:none;scale:1;translate:0 0}}
@media (forced-colors:active){dialog{border:1px solid CanvasText}}
</style><dialog part="panel"><slot></slot></dialog>`

let locks = 0
let previousOverflow = ''

function lockScroll(on: boolean): void {
  const root = document.documentElement
  if (on) {
    if (locks++ === 0) {
      previousOverflow = root.style.overflow
      root.style.overflow = 'hidden'
    }
  } else if (locks > 0 && --locks === 0) root.style.overflow = previousOverflow
}

/**
 * `<tobi-dialog>` — 페이지 위로 떠오르는 유리 모달. 네이티브 `<dialog>` 위에 있어서 포커스 가두기, Esc, 뒤 페이지 비활성화가 그대로다.
 * 속성: `open`, `label`(접근성 이름), `no-light-dismiss`(바깥을 눌러도 닫히지 않는다).
 * 안쪽에서 `data-close`가 붙은 요소를 누르면 닫히고, 그 값이 `returnValue`가 된다.
 * 메서드: `show()`, `close(returnValue?)`. 이벤트: `close`, `cancel`(취소할 수 있다).
 */
export class TobiDialog extends Base {
  static observedAttributes = ['open', 'label']

  private dialog: HTMLDialogElement
  private glass: GlassHandle | null = null
  private locked = false
  private abort: AbortController | null = null

  constructor() {
    super()
    this.attachShadow({ mode: 'open' }).innerHTML = TEMPLATE
    this.dialog = this.shadowRoot!.querySelector('dialog')!
  }

  get open(): boolean {
    return this.hasAttribute('open')
  }
  set open(v: boolean) {
    this.toggleAttribute('open', Boolean(v))
  }
  get returnValue(): string {
    return this.dialog.returnValue
  }

  show(): void {
    this.open = true
  }

  close(returnValue?: string): void {
    if (returnValue !== undefined) this.dialog.returnValue = returnValue
    this.open = false
  }

  connectedCallback(): void {
    this.abort = new AbortController()
    const signal = this.abort.signal
    this.dialog.addEventListener(
      'close',
      () => {
        // close 이벤트는 늦게 온다. 그 사이에 다시 열렸다면 상태는 건드리지 않는다
        if (!this.dialog.open) {
          this.lock(false)
          // Esc나 폼으로 닫혔을 때 속성을 맞춘다
          if (this.open) this.removeAttribute('open')
        }
        this.dispatchEvent(new Event('close'))
      },
      { signal },
    )
    this.dialog.addEventListener(
      'cancel',
      (e) => {
        if (!this.dispatchEvent(new Event('cancel', { cancelable: true }))) e.preventDefault()
      },
      { signal },
    )
    this.dialog.addEventListener(
      'click',
      (e) => {
        // 패널 바깥(::backdrop)을 누른 경우에만 target이 dialog 자신이고 좌표가 패널 밖이다
        if (e.target !== this.dialog || this.hasAttribute('no-light-dismiss')) return
        const r = this.dialog.getBoundingClientRect()
        const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
        if (!inside && this.dispatchEvent(new Event('cancel', { cancelable: true }))) this.close()
      },
      { signal },
    )
    this.addEventListener(
      'click',
      (e) => {
        const closer = (e.target as Element | null)?.closest?.('[data-close]')
        if (closer && this.contains(closer)) this.close(closer.getAttribute('data-close') ?? '')
      },
      { signal },
    )
    this.glass = attachGlass(this.dialog)
    this.apply()
  }

  disconnectedCallback(): void {
    this.abort?.abort()
    this.abort = null
    if (this.dialog.open) this.dialog.close()
    this.lock(false)
    this.glass?.destroy()
    this.glass = null
  }

  attributeChangedCallback(): void {
    if (this.isConnected) this.apply()
  }

  private lock(on: boolean): void {
    if (on === this.locked) return
    this.locked = on
    lockScroll(on)
  }

  private apply(): void {
    const label = this.getAttribute('label')
    if (label) this.dialog.setAttribute('aria-label', label)
    else this.dialog.removeAttribute('aria-label')
    if (this.open && !this.dialog.open) {
      if (typeof this.dialog.showModal === 'function') this.dialog.showModal()
      else this.dialog.setAttribute('open', '')
      this.lock(true)
      this.glass?.refresh()
    } else if (!this.open && this.dialog.open) this.dialog.close()
  }
}

define('tobi-dialog', TobiDialog)

declare global {
  interface HTMLElementTagNameMap {
    'tobi-dialog': TobiDialog
  }
}
