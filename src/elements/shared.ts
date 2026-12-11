import { batchGlass } from '../dom/glass'
/** 서버에서 모듈을 불러와도 터지지 않도록: HTMLElement가 없으면 빈 클래스를 상속한다. */
export const Base: typeof HTMLElement =
  typeof HTMLElement === 'undefined' ? (class {} as unknown as typeof HTMLElement) : HTMLElement

export function define(name: string, ctor: CustomElementConstructor): void {
  if (typeof customElements === 'undefined' || customElements.get(name)) return
  // 문서에 이미 있는 요소는 정의하는 순간 한꺼번에 깨어난다: 그 유리를 모아서 그린다
  batchGlass(() => customElements.define(name, ctor))
}

/**
 * Firefox는 라벨 안 요소의 그림자 트리를 누른 click을 라벨 밖의 click으로 보고, 같은 작업 안에서 요소에 사용자 click을 한 번 더 보낸다.
 * 사람이 한 작업 안에서 두 번 누를 수는 없으니, 같은 작업 안의 두 번째 사용자 click을 메아리로 보고 걸러낸다.
 * 스크립트의 `click()`(신뢰되지 않은 click)은 언제나 지나간다.
 */
export function clickEcho(): (e: Event) => boolean {
  let pending = false
  return (e) => {
    if (!e.isTrusted) return false
    if (pending) return true
    pending = true
    setTimeout(() => (pending = false))
    return false
  }
}

/** 사용자가 직접 준 속성은 덮어쓰지 않는다. */
export function defaultAttr(element: HTMLElement, name: string, value: string): void {
  if (!element.hasAttribute(name)) element.setAttribute(name, value)
}

export function emit(element: HTMLElement, type: 'input' | 'change'): void {
  element.dispatchEvent(new Event(type, { bubbles: true, composed: true }))
}

/** 폼 연결: ElementInternals가 없는 환경에서는 조용히 건너뛴다. */
export function internalsOf(element: HTMLElement): ElementInternals | null {
  try {
    return typeof element.attachInternals === 'function' ? element.attachInternals() : null
  } catch {
    return null
  }
}

