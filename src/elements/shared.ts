import { batchGlass } from '../dom/glass'
/** 서버에서 모듈을 불러와도 터지지 않도록: HTMLElement가 없으면 빈 클래스를 상속한다. */
export const Base: typeof HTMLElement =
  typeof HTMLElement === 'undefined' ? (class {} as unknown as typeof HTMLElement) : HTMLElement

export function define(name: string, ctor: CustomElementConstructor): void {
  if (typeof customElements === 'undefined' || customElements.get(name)) return
  // 문서에 이미 있는 요소는 정의하는 순간 한꺼번에 깨어난다: 그 유리를 모아서 그린다
  batchGlass(() => customElements.define(name, ctor))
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

export const THUMB_GLASS = { bevel: 9, depth: 18, blur: 0, saturate: 1.25, specular: 0.7, fallbackBlur: 1.5 } as const
