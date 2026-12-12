import { Base, internalsOf } from './shared'

/** 브라우저가 고른 것 없이 보내려 할 때의 말. 페이지의 말로 바꾸려면 `setCustomValidity()`를 쓴다. */
const MISSING = 'Select an option.'

/** 항목의 값: `value` 속성, `data-value`, 없으면 글. `<tobi-segmented>`와 같은 규칙. */
export const valueOf = (item: Element): string => item.getAttribute('value') ?? item.getAttribute('data-value') ?? (item.textContent ?? '').trim()

/** 항목이 꺼졌는가: `disabled` 속성이나 `aria-disabled="true"`. */
export const disabledOf = (item: Element): boolean => item.hasAttribute('disabled') || item.getAttribute('aria-disabled') === 'true'

/** 화살표·글자 키가 아닌 조합(Ctrl·Alt·Meta)은 페이지와 브라우저의 것이다. */
export const modified = (e: KeyboardEvent): boolean => e.altKey || e.ctrlKey || e.metaKey

/**
 * 정의되기 전에 스크립트가 넣은 값(요소 자신의 속성으로 남는다)을 걷어 두고, 돌려준 함수가 접근자로 다시 넣는다 (한 번만).
 * 생성자(필드 초기화)에서 부른다: 업그레이드의 attributeChangedCallback이 접근자 대신 그 값을 읽지 않게.
 * 컨트롤 파일은 늦게 붙으므로, 그 사이에 `el.value = …`를 한 페이지도 값을 잃지 않는다. 처음 값(reset이 돌아갈 값)을
 * 마크업에서 읽은 뒤에 다시 넣는다: 네이티브처럼 스크립트가 넣은 값은 기본값이 되지 않는다.
 */
export function takeProperties(element: HTMLElement, names: readonly string[]): () => void {
  const record = element as unknown as Record<string, unknown>
  const saved: [string, unknown][] = []
  for (const name of names) {
    if (!Object.prototype.hasOwnProperty.call(element, name)) continue
    saved.push([name, record[name]])
    delete record[name]
  }
  return () => {
    for (const [name, value] of saved.splice(0)) record[name] = value
  }
}

/**
 * 하나(또는 여럿)를 고르는 폼 컨트롤의 바탕: 이름, 끄기(`disabled`와 꺼진 `<fieldset>`), 필수(`required`), 폼 검사.
 * `<tobi-radio-group>`과 `<tobi-listbox>`가 쓴다. 고르는 방법과 값은 하위 클래스가 정한다.
 */
export class FormControl extends Base {
  static formAssociated = true

  protected internals: ElementInternals | null = null
  private custom = ''

  constructor() {
    super()
    this.internals = internalsOf(this)
  }

  get name(): string {
    return this.getAttribute('name') ?? ''
  }
  set name(v: string) {
    this.setAttribute('name', v)
  }
  get disabled(): boolean {
    return this.hasAttribute('disabled')
  }
  set disabled(v: boolean) {
    this.toggleAttribute('disabled', Boolean(v))
  }
  get required(): boolean {
    return this.hasAttribute('required')
  }
  set required(v: boolean) {
    this.toggleAttribute('required', Boolean(v))
  }
  get form(): HTMLFormElement | null {
    return this.internals?.form ?? null
  }
  get validity(): ValidityState | null {
    return this.internals?.validity ?? null
  }
  get validationMessage(): string {
    return this.internals?.validationMessage ?? ''
  }
  get willValidate(): boolean {
    return this.internals?.willValidate ?? false
  }
  checkValidity(): boolean {
    return this.internals?.checkValidity() ?? true
  }
  reportValidity(): boolean {
    return this.internals?.reportValidity() ?? true
  }
  /** 네이티브와 같다: 빈 글이 아니면 그 말로 폼 보내기를 막는다. */
  setCustomValidity(message: string): void {
    this.custom = String(message ?? '')
    this.update()
  }

  formDisabledCallback(disabled: boolean): void {
    this.toggleAttribute('data-form-disabled', disabled)
    this.update()
  }

  /** 스스로 꺼졌거나 꺼진 `<fieldset>` 안에 있다. */
  protected get blocked(): boolean {
    return this.disabled || this.hasAttribute('data-form-disabled')
  }

  /** 상태를 속성·폼 값에 다시 칠한다. 하위 클래스가 채운다. */
  protected update(): void {}

  /** 폼 검사 상태를 정한다. `anchor`는 브라우저가 말풍선을 띄울 자리(자식 항목). */
  protected validate(empty: boolean, anchor?: HTMLElement): void {
    if (this.required) this.setAttribute('aria-required', 'true')
    else this.removeAttribute('aria-required')
    const internals = this.internals
    if (!internals) return
    if (this.custom) internals.setValidity({ customError: true }, this.custom, anchor)
    else if (this.required && empty) internals.setValidity({ valueMissing: true }, MISSING, anchor)
    else internals.setValidity({})
  }
}
