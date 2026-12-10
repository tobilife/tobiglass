import { attachGlass, batchGlass, glassOf, refreshGlassWithin, type GlassMode } from './glass'
import { attachPress, type PressHandle } from './press'

const MODES: readonly string[] = ['auto', 'refract', 'frost', 'off']
const presses = new WeakMap<HTMLElement, PressHandle>()
// 자동으로 붙인 유리: 표시가 사라지면 걷는다. 스크립트로 붙인 유리는 건드리지 않는다
const automatic = new WeakSet<HTMLElement>()

// Tailwind 등 클래스로 쓰는 경우: class="tobi-glass" = data-glass, class="tobi-press" = data-glass-press
const wantsGlass = (e: HTMLElement) => e.hasAttribute('data-glass') || e.classList.contains('tobi-glass')
const wantsPress = (e: HTMLElement) => e.hasAttribute('data-glass-press') || e.classList.contains('tobi-press')

function sync(element: HTMLElement): void {
  if (wantsGlass(element)) {
    const value = element.getAttribute('data-glass') ?? ''
    // 속성 값이 비었으면 mode는 CSS(--glass-mode)나 기본값을 따른다
    attachGlass(element, MODES.includes(value) ? { mode: value as GlassMode } : {})
    automatic.add(element)
  } else if (automatic.has(element)) {
    automatic.delete(element)
    glassOf(element)?.destroy()
  }

  const press = presses.get(element)
  if (wantsPress(element)) {
    if (!press) presses.set(element, attachPress(element))
  } else if (press) {
    press.destroy()
    presses.delete(element)
  }
}

const SELECTOR = '[data-glass],[data-glass-press],.tobi-glass,.tobi-press'

function scan(node: Node): void {
  if (!(node instanceof Element)) return
  if (node instanceof HTMLElement && node.matches(SELECTOR)) sync(node)
  for (const child of node.querySelectorAll<HTMLElement>(SELECTOR)) sync(child)
}

function drop(node: Node): void {
  if (!(node instanceof Element)) return
  const each = (element: Element) => {
    // 다른 곳으로 옮겨진 것(아직 문서 안)은 그대로 둔다
    if (!(element instanceof HTMLElement) || element.isConnected) return
    if (automatic.has(element)) glassOf(element)?.destroy()
    automatic.delete(element)
    presses.get(element)?.destroy()
    presses.delete(element)
  }
  each(node)
  node.querySelectorAll(SELECTOR).forEach(each)
}

const observed = new WeakMap<Node, MutationObserver>()

/**
 * `data-glass`가 붙은 요소를 자동으로 유리로 만든다 (나중에 추가·제거되는 것 포함).
 * `data-glass-press`는 젤 같은 누름을 더한다. 옵션은 CSS `--glass-*`로 준다.
 * 클래스 `tobi-glass`·`tobi-press`도 같다 (Tailwind). 클래스가 바뀌면 `--glass-*`를 다시 읽는다.
 * 섀도 루트 안을 지켜보려면 그 루트를 넘긴다. 돌려받은 함수를 부르면 지켜보기를 멈춘다.
 */
export function observeGlass(target?: Document | ShadowRoot | Element): () => void {
  if (typeof document === 'undefined' || typeof MutationObserver !== 'function') return () => {}
  const root = target ?? document
  const running = observed.get(root)
  if (running) return () => stop(root)
  const observer = new MutationObserver((records) => batchGlass(() => {
    // 클래스가 바뀐 조상: 그 안 유리의 --glass-* 값이 달라졌을 수 있다
    const restyled = new Set<Node>()
    for (const record of records) {
      if (record.type === 'attributes') {
        const target = record.target
        if (!(target instanceof HTMLElement)) continue
        if (record.attributeName !== 'class' || automatic.has(target) || presses.has(target) || target.matches(SELECTOR)) sync(target)
        else if (glassOf(target)) glassOf(target)?.refresh()
        if (target.childElementCount) restyled.add(target)
        continue
      }
      record.removedNodes.forEach(drop)
      record.addedNodes.forEach(scan)
    }
    refreshGlassWithin(restyled)
  }))
  observer.observe(root, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['data-glass', 'data-glass-press', 'class'],
  })
  observed.set(root, observer)
  const start = () =>
    batchGlass(() => {
      for (const element of (root as ParentNode).querySelectorAll<HTMLElement>(SELECTOR)) sync(element)
    })
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true })
  else start()
  return () => stop(root)
}

function stop(root: Node): void {
  observed.get(root)?.disconnect()
  observed.delete(root)
}
