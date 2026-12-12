import { prefersReducedMotion } from '../core/spring'
import { DISCLOSURE_CSS } from '../dom/skins/disclosure'
import { modified } from './control'
import { stepIndex } from './roving'
import { Base } from './shared'
import { adoptCss, adoptTokens, rootOf } from './sheet'

const CSS = DISCLOSURE_CSS.replace(/&/g, () => 'tobi-disclosure')
const DURATION = 300
const EASING = 'cubic-bezier(.3,1.1,.4,1)'
/** `<details name>`이 하나만 열리게 하는 엔진 (Chrome 120, Safari 17.2, Firefox 130). 아니면 요소가 대신한다. */
const EXCLUSIVE = typeof HTMLDetailsElement === 'undefined' || 'name' in HTMLDetailsElement.prototype

/** 바깥 크기(테두리·여백 포함)에서 내용 칸을 뺀 몫: 닫힌 높이 = 요약 줄 + 이것. */
function chrome(element: HTMLElement): number {
  const s = getComputedStyle(element)
  return [s.paddingTop, s.paddingBottom, s.borderTopWidth, s.borderBottomWidth].reduce((sum, value) => sum + (parseFloat(value) || 0), 0)
}

/**
 * `<tobi-disclosure>` — 네이티브 `<details>`를 꾸미고 높이가 자라며 열고 줄며 닫는다. 자식 `<details>` 하나는 펼침 단락,
 * 여럿이면 아코디언이다 (`<details name="…">`이면 하나만 열린다: 네이티브). 의미와 키보드(Enter·Space), 페이지 안 찾기로 열림, `toggle` 이벤트는
 * 모두 네이티브 그대로다. 여럿일 때는 위아래 화살표와 Home·End가 요약 줄 사이를 옮긴다. 동작 줄이기에서는 움직이지 않고 바로 바뀐다.
 * 속성은 없다: 열림은 각 `<details>`의 `open`.
 */
export class TobiDisclosure extends Base {
  private abort: AbortController | null = null
  private running = new WeakMap<HTMLDetailsElement, Animation>()

  /** 펼침 단락들, 문서 순서. */
  get items(): HTMLDetailsElement[] {
    return Array.from(this.children).filter((child): child is HTMLDetailsElement => child instanceof HTMLDetailsElement)
  }

  connectedCallback(): void {
    adoptTokens(this)
    adoptCss(rootOf(this), 'disclosure', CSS)
    this.abort = new AbortController()
    const signal = this.abort.signal
    this.addEventListener('click', this.onClick, { signal })
    this.addEventListener('keydown', this.onKey, { signal })
    // `toggle`은 거품이 일지 않는다: 잡기 단계에서 듣는다
    if (!EXCLUSIVE) this.addEventListener('toggle', this.onToggle, { signal, capture: true })
  }

  disconnectedCallback(): void {
    this.abort?.abort()
    this.abort = null
  }

  /**
   * 스크립트에서 움직이며 열고 닫는다 (`details.open = …`은 움직임 없이 바로 바뀐다). `open`이 없으면 뒤집는다:
   * 닫히는 중(아직 `open`)인 단락은 닫힌 것으로 보고 다시 연다.
   */
  toggle(details: HTMLDetailsElement, open = details.getAttribute('data-moving') === 'close' || !details.open): void {
    const summary = this.summaryOf(details)
    if (!summary || typeof details.animate !== 'function' || prefersReducedMotion()) {
      details.open = open
      return
    }
    // 움직이는 중이면 지금 높이에서 이어 간다: 재고 나서 앞의 움직임을 지운다
    const from = details.getBoundingClientRect().height
    this.running.get(details)?.cancel()
    details.open = true
    const to = open ? details.getBoundingClientRect().height : summary.getBoundingClientRect().height + chrome(details)
    if (Math.abs(to - from) < 1) {
      details.open = open
      return
    }
    // 꺾쇠는 닫히기 시작할 때 바로 돌아간다 (`[data-moving=close]`)
    details.setAttribute('data-moving', open ? 'open' : 'close')
    const animation = details.animate({ height: [`${from}px`, `${to}px`] }, { duration: DURATION, easing: EASING })
    this.running.set(details, animation)
    const done = (): void => {
      if (this.running.get(details) !== animation) return
      this.running.delete(details)
      details.removeAttribute('data-moving')
    }
    animation.onfinish = () => {
      if (!open) details.open = false
      done()
    }
    animation.oncancel = done
  }

  private summaryOf(details: HTMLDetailsElement): HTMLElement | null {
    const first = details.firstElementChild
    return first instanceof HTMLElement && first.localName === 'summary' ? first : null
  }

  /** 이 요소의 펼침 단락의 요약 줄이면 그 단락. */
  private itemOf(target: EventTarget | null): HTMLDetailsElement | null {
    const summary = target instanceof Element ? target.closest('summary') : null
    const details = summary?.parentElement
    return details instanceof HTMLDetailsElement && details.parentElement === this && this.summaryOf(details) === summary ? details : null
  }

  /** `<details name>`을 모르는 엔진: 하나가 열리면 이 요소 안의 같은 이름을 닫는다 (네이티브처럼 바로). */
  private onToggle = (e: Event): void => {
    const details = e.target
    if (!(details instanceof HTMLDetailsElement) || details.parentElement !== this || !details.open) return
    const name = details.getAttribute('name')
    if (!name) return
    for (const other of this.items) if (other !== details && other.open && other.getAttribute('name') === name) other.open = false
  }

  private onClick = (e: MouseEvent): void => {
    const details = this.itemOf(e.target)
    if (!details || e.defaultPrevented) return
    // 요약 줄 안의 링크·단추는 그것의 일을 한다
    const control = e.target instanceof Element ? e.target.closest('a,button,input,select,textarea,label') : null
    if (control && details.contains(control)) return
    e.preventDefault()
    this.toggle(details)
  }

  private onKey = (e: KeyboardEvent): void => {
    const details = this.itemOf(e.target)
    const items = this.items
    if (!details || items.length < 2 || modified(e)) return
    // 아코디언의 머리줄 사이: 위아래와 Home·End (WAI-ARIA 아코디언). 좌우는 페이지의 것으로 남긴다
    const next = stepIndex(e.key, items.indexOf(details), items.length, { orientation: 'vertical' })
    if (next < 0) return
    const target = items[next]
    if (!target) return
    e.preventDefault()
    this.summaryOf(target)?.focus()
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'tobi-disclosure': TobiDisclosure
  }
}
