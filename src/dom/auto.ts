import { attachGlass, batchGlass, glassOf, type GlassMode } from './glass'
import { attachPress, type PressHandle } from './press'

const MODES: readonly string[] = ['auto', 'refract', 'frost', 'off']
const presses = new WeakMap<HTMLElement, PressHandle>()

function sync(element: HTMLElement): void {
  if (element.hasAttribute('data-glass')) {
    const value = element.getAttribute('data-glass') ?? ''
    // 속성 값이 비었으면 mode는 CSS(--glass-mode)나 기본값을 따른다
    attachGlass(element, MODES.includes(value) ? { mode: value as GlassMode } : {})
  } else glassOf(element)?.destroy()

  const press = presses.get(element)
  if (element.hasAttribute('data-glass-press')) {
    if (!press) presses.set(element, attachPress(element))
  } else if (press) {
    press.destroy()
    presses.delete(element)
  }
}

const SELECTOR = '[data-glass],[data-glass-press]'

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
    glassOf(element)?.destroy()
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
 * 섀도 루트 안을 지켜보려면 그 루트를 넘긴다. 돌려받은 함수를 부르면 지켜보기를 멈춘다.
 */
export function observeGlass(target?: Document | ShadowRoot | Element): () => void {
  if (typeof document === 'undefined' || typeof MutationObserver !== 'function') return () => {}
  const root = target ?? document
  const running = observed.get(root)
  if (running) return () => stop(root)
  const observer = new MutationObserver((records) => batchGlass(() => {
    for (const record of records) {
      if (record.type === 'attributes') {
        if (record.target instanceof HTMLElement) sync(record.target)
        continue
      }
      record.removedNodes.forEach(drop)
      record.addedNodes.forEach(scan)
    }
  }))
  observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-glass', 'data-glass-press'] })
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
