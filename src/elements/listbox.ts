import { LISTBOX_CSS } from '../dom/skins/listbox'
import { disabledOf, FormControl, modified, takeProperties, valueOf } from './control'
import { stepIndex, typeahead } from './roving'
import { defaultAttr, emit } from './shared'
import { adoptCss, adoptTokens, rootOf } from './sheet'

const CSS = LISTBOX_CSS.replace(/&/g, () => 'tobi-listbox')
let uid = 0

/** 이름으로 찾기에 쓰는 글. */
const labelOf = (option: Element): string => option.getAttribute('aria-label') ?? option.textContent ?? ''

/**
 * `<tobi-listbox>` — 늘 보이는 목록에서 하나(또는 `multiple`이면 여럿)를 고른다. 자식 요소 하나가 항목 하나다
 * (`<div data-value="…">`, 안에 아이콘·설명 같은 내용을 넣어도 된다). `role="group"` 자식은 항목을 묶고, 그 안의 `data-group-label` 자식이 그룹 이름이 된다.
 * `role="separator"`는 줄. 숨긴(`hidden`) 항목은 건너뛰지만 골라 둔 값은 남는다: 걸러 보여 주거나 다시 그려도 고른 것을 잃지 않는다.
 * 키보드: 화살표, Home·End, 첫 글자로 찾기. 하나 고르기에서는 고른 것이 초점을 따라가고, 여럿 고르기에서는 Space·Enter·누르기가 넣고 빼며,
 * Shift+화살표가 옮기며 넣고, Ctrl/⌘+A가 모두 고른다. 탭 정지는 하나.
 * 속성: `value` `name` `multiple` `required` `disabled` `orientation`. 처음 고른 것은 `value`나 항목의 `aria-selected="true"`.
 * 이벤트: `input`, `change`. 이름은 `aria-label`, `aria-labelledby`나 `<label for>`로 준다. 유리판으로 그리려면 `data-glass`.
 */
export class TobiListbox extends FormControl {
  static observedAttributes = ['value', 'multiple', 'disabled', 'required', 'orientation', 'name']

  /** 고른 값들, 고른 순서. 항목이 없어져도 남는다. */
  private chosen = new Set<string>()
  private initial: string[] = []
  private seen = false
  private known = new WeakSet<Element>()
  /** 초점을 받았던 항목: 탭 정지. */
  private active: HTMLElement | null = null
  private find = typeahead()
  private observer: MutationObserver | null = null
  private abort: AbortController | null = null
  private writing = false
  /** 사용자가 고른 적이 있다: 그 뒤로는 늦게 온 `aria-selected`가 reset 값을 바꾸지 않는다. */
  private touched = false
  private restore = takeProperties(this, ['value', 'values', 'name', 'multiple', 'disabled', 'required', 'orientation'])

  get multiple(): boolean {
    return this.hasAttribute('multiple')
  }
  set multiple(v: boolean) {
    this.toggleAttribute('multiple', Boolean(v))
  }
  get orientation(): 'vertical' | 'horizontal' {
    return this.getAttribute('orientation') === 'horizontal' ? 'horizontal' : 'vertical'
  }
  set orientation(v: 'vertical' | 'horizontal') {
    this.setAttribute('orientation', v)
  }
  /** 고른 값 (여럿이면 첫째). 없으면 빈 글. 바꾸면 그 하나만 골라진다 (이벤트는 없다). */
  get value(): string {
    return this.chosen.values().next().value ?? ''
  }
  set value(v: string) {
    this.values = v === '' || v == null ? [] : [String(v)]
  }
  /** 고른 값 모두. 하나 고르기에서는 첫째만 쓴다. */
  get values(): string[] {
    return [...this.chosen]
  }
  set values(list: readonly string[]) {
    const next = this.multiple ? [...new Set(list.map(String))] : list.slice(0, 1).map(String)
    this.chosen = new Set(next)
    this.reflect()
    this.update()
  }
  /** 항목들 (숨긴 것 포함), 문서 순서. */
  get options(): HTMLElement[] {
    return this.collect(true)
  }
  get selectedOptions(): HTMLElement[] {
    return this.collect(true).filter((option) => this.chosen.has(valueOf(option)))
  }

  connectedCallback(): void {
    defaultAttr(this, 'role', 'listbox')
    adoptTokens(this)
    adoptCss(rootOf(this), 'listbox', CSS)
    this.abort = new AbortController()
    const signal = this.abort.signal
    this.addEventListener('click', this.onClick, { signal })
    this.addEventListener('keydown', this.onKey, { signal })
    this.addEventListener('focusin', this.onFocus, { signal })
    // 항목이 들고 나거나 숨겨지거나 꺼지면 다시 칠한다. 우리가 쓰는 속성(aria-selected, tabindex)은 보지 않는다: 되먹임이 없다
    if (typeof MutationObserver === 'function') {
      // 목록 자신의 속성은 attributeChangedCallback이 맡는다: 여기서 다시 칠하면 update가 쓰는 aria-disabled가 다시 기록되어 끝없이 돈다
      this.observer = new MutationObserver((records) => {
        if (records.some((record) => record.type === 'childList' || record.target !== this)) this.update()
      })
      this.observer.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'disabled', 'aria-disabled', 'value', 'data-value'] })
    }
    this.update()
    // 처음 고른 것은 전환 없이 그린다: 컨트롤 파일은 페이지가 그려진 뒤에 붙으므로, 두 프레임 뒤에야 전환을 켠다 (data-ready)
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => requestAnimationFrame(() => this.setAttribute('data-ready', '')))
    if (!this.seen) {
      this.seen = true
      this.initial = this.values
    }
    // 정의 전에 스크립트가 넣은 값: 지금 값이 되지만 reset이 돌아갈 값은 마크업의 것이다 (네이티브와 같다)
    this.restore()
  }

  disconnectedCallback(): void {
    this.abort?.abort()
    this.abort = null
    this.observer?.disconnect()
    this.observer = null
  }

  attributeChangedCallback(name: string): void {
    if (this.writing) return
    if (name === 'value') this.chosen = new Set(this.getAttribute('value') ? [this.getAttribute('value') ?? ''] : [])
    else if (name === 'multiple' && !this.multiple) {
      if (this.chosen.size > 1) this.chosen = new Set([this.value])
      this.reflect()
    }
    if (this.isConnected) this.update()
  }

  formResetCallback(): void {
    this.touched = false
    this.values = this.initial
  }

  formStateRestoreCallback(state: unknown): void {
    if (typeof state === 'string') this.values = state ? state.split('\n') : []
  }

  /** 항목을 모은다. `all`이 아니면 숨긴 것을 뺀다. 역할이 없는 자식은 항목이 된다. */
  private collect(all: boolean): HTMLElement[] {
    const out: HTMLElement[] = []
    const visit = (parent: Element, inGroup: boolean): void => {
      for (const child of Array.from(parent.children)) {
        // 유리의 WebGL 층(캔버스)은 Safari·Firefox에서 목록 안에 붙는다: 항목이 아니다
        if (!(child instanceof HTMLElement) || child.matches('template,script,style,[data-tobiglass-canvas]')) continue
        if (!all && child.hidden) continue
        const role = child.getAttribute('role')
        if (role === 'group' && !inGroup) visit(child, true)
        // 다른 역할(separator, presentation …)과 그룹 이름은 항목이 아니다
        else if (role === 'option' || (role === null && !child.hasAttribute('data-group-label'))) out.push(child)
      }
    }
    visit(this, false)
    return out
  }

  /** 하나 고르기에서는 `value` 속성이 고른 것을 비춘다 (`<tobi-segmented>`와 같다). */
  private reflect(): void {
    if (this.multiple) return
    this.writing = true
    const value = this.value
    if (value) this.setAttribute('value', value)
    else this.removeAttribute('value')
    this.writing = false
  }

  /** 처음 보는 항목이 `aria-selected="true"`를 달고 왔으면 고른 것에 넣는다 (스크립트가 그린 목록). */
  private adopt(options: HTMLElement[]): void {
    const fresh = options.filter((option) => !this.known.has(option))
    for (const option of fresh) this.known.add(option)
    // 처음 연결될 때 `value` 속성이 있으면 그것이 이긴다
    if (!this.seen && this.hasAttribute('value')) return
    const marked = fresh.filter((option) => option.getAttribute('aria-selected') === 'true').map(valueOf)
    if (!marked.length) return
    if (this.multiple) for (const value of marked) this.chosen.add(value)
    else this.chosen = new Set(marked.slice(-1))
    this.reflect()
    // 파서나 스크립트가 항목을 목록보다 늦게 넣었다: 사용자가 고르기 전이면 이것이 reset 값이다 (네이티브의 기본 선택)
    if (this.seen && !this.touched) this.initial = this.values
  }

  protected override update(): void {
    const all = this.collect(true)
    this.adopt(all)
    const visible = all.filter((option) => !option.hidden)
    const blocked = this.blocked
    const horizontal = this.orientation === 'horizontal'
    if (this.multiple) this.setAttribute('aria-multiselectable', 'true')
    else this.removeAttribute('aria-multiselectable')
    if (horizontal) this.setAttribute('aria-orientation', 'horizontal')
    else this.removeAttribute('aria-orientation')
    if (blocked) this.setAttribute('aria-disabled', 'true')
    else this.removeAttribute('aria-disabled')
    // 탭 정지: 초점을 받았던 것, 고른 것 가운데 첫째, 고를 수 있는 첫째 순서
    const usable = visible.filter((option) => !disabledOf(option))
    const stop =
      (this.active && usable.includes(this.active) ? this.active : undefined) ?? usable.find((option) => this.chosen.has(valueOf(option))) ?? usable[0]
    for (const option of all) {
      defaultAttr(option, 'role', 'option')
      option.setAttribute('aria-selected', String(this.chosen.has(valueOf(option))))
      if (blocked || option.hidden) option.removeAttribute('tabindex')
      else option.tabIndex = option === stop ? 0 : -1
    }
    this.labelGroups()
    this.writeForm(stop)
  }

  /** 그룹 안의 `data-group-label` 자식이 그룹의 이름이 된다. */
  private labelGroups(): void {
    for (const group of Array.from(this.children)) {
      if (group.getAttribute('role') !== 'group' || group.hasAttribute('aria-label') || group.hasAttribute('aria-labelledby')) continue
      const label = group.querySelector(':scope > [data-group-label]')
      if (!label) continue
      defaultAttr(label as HTMLElement, 'role', 'presentation')
      if (!label.id) label.id = `tobi-listbox-group-${++uid}`
      group.setAttribute('aria-labelledby', label.id)
    }
  }

  private writeForm(anchor: HTMLElement | undefined): void {
    const values = this.values
    const internals = this.internals
    if (internals) {
      if (!this.multiple) internals.setFormValue(values[0] ?? null)
      else if (!this.name || !values.length) internals.setFormValue(null, values.join('\n'))
      else {
        // 여럿이면 같은 이름으로 값마다 한 줄씩 보낸다 (네이티브 `<select multiple>`과 같다)
        const data = new FormData()
        for (const value of values) data.append(this.name, value)
        internals.setFormValue(data, values.join('\n'))
      }
    }
    this.validate(values.length === 0, anchor)
  }

  private optionAt(target: EventTarget | null): HTMLElement | null {
    if (!(target instanceof Element)) return null
    const option = this.collect(false).find((candidate) => candidate.contains(target))
    return option ?? null
  }

  /** 사용자가 고른 것을 바꾼다. 바뀌었으면 `input`과 `change`. */
  private commit(next: Iterable<string>): void {
    const list = [...next]
    const before = this.values.join('\n')
    this.values = list
    if (this.values.join('\n') === before) return
    this.touched = true
    emit(this, 'input')
    emit(this, 'change')
  }

  private toggle(option: HTMLElement): void {
    const value = valueOf(option)
    const next = new Set(this.chosen)
    if (next.has(value)) next.delete(value)
    else next.add(value)
    this.commit(next)
  }

  private moveTo(option: HTMLElement, extend: boolean): void {
    this.active = option
    option.focus()
    if (!this.multiple) this.commit([valueOf(option)])
    else if (extend && !this.chosen.has(valueOf(option))) this.commit([...this.chosen, valueOf(option)])
    else this.update()
  }

  private onFocus = (e: FocusEvent): void => {
    const option = this.optionAt(e.target)
    if (option && option !== this.active) {
      this.active = option
      this.update()
    }
  }

  private onClick = (e: MouseEvent): void => {
    if (this.blocked) return
    const option = this.optionAt(e.target)
    if (!option) {
      // `<label for>`가 목록을 누르면 탭 정지로 초점을 보낸다
      if (e.target === this) this.collect(false).find((candidate) => candidate.tabIndex === 0)?.focus()
      return
    }
    if (disabledOf(option)) return
    this.active = option
    // 누른 줄이 초점을 받게 한다 (엔진마다 다르다): 화살표가 거기서 이어 간다
    if (rootOf(this).activeElement !== option) option.focus({ preventScroll: true })
    if (this.multiple) this.toggle(option)
    else this.commit([valueOf(option)])
  }

  private onKey = (e: KeyboardEvent): void => {
    const current = this.optionAt(e.target)
    if (!current || this.blocked) return
    const usable = this.collect(false).filter((option) => !disabledOf(option))
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'a' && this.multiple) {
      e.preventDefault()
      // 모두 골라져 있으면 모두 뺀다 (WAI-ARIA 목록의 선택 사항). 숨긴 항목에 골라 둔 값은 남는다
      const all = usable.map(valueOf)
      this.commit(all.every((value) => this.chosen.has(value)) ? [...this.chosen].filter((value) => !all.includes(value)) : [...this.chosen, ...all])
      return
    }
    if (modified(e)) return
    // Space는 초점 받은 줄을 고른다 (여럿이면 넣고 뺀다). Enter는 여럿 고르기에서만: 하나 고르기에서는 폼의 것으로 남긴다
    if (e.key === ' ' || (e.key === 'Enter' && this.multiple)) {
      e.preventDefault()
      if (disabledOf(current)) return
      if (this.multiple) this.toggle(current)
      else this.commit([valueOf(current)])
      return
    }
    const at = usable.indexOf(current)
    const rtl = getComputedStyle(this).direction === 'rtl'
    // 목록은 끝에서 돌지 않는다 (WAI-ARIA 목록, 네이티브 `<select size>`)
    let next = stepIndex(e.key, at, usable.length, { rtl, orientation: this.orientation, wrap: false })
    const arrow = next >= 0
    if (!arrow) next = this.find(e.key, usable.map(labelOf), at)
    if (next < 0) return
    e.preventDefault()
    const target = usable[next]
    if (target) this.moveTo(target, arrow && e.shiftKey)
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'tobi-listbox': TobiListbox
  }
}
