import { animate, prefersReducedMotion, Spring, type SpringConfig } from '../core/spring'

// 움직임 속성: data-reveal(들어오며 나타남), data-reveal-stagger(자식들을 차례로), data-tilt(포인터를 따라 기울기), data-count(숫자 세기).
// 스크립트가 없거나 움직임을 줄이라는 설정이면 내용은 처음부터 보인다: 숨김은 html[data-tobi-motion] 아래에서만 건다.

const EASE = 'cubic-bezier(.2,.7,.2,1)'
const CSS_TEXT = `
:where(html[data-tobi-motion]) :where([data-reveal]:not([data-revealed])){opacity:0;translate:var(--_rx,0) var(--_ry,26px);scale:var(--_rs,1)}
:where(html[data-tobi-motion]) :where([data-reveal][data-reveal-solid]:not([data-revealed])){opacity:1}
:where([data-reveal=down]){--_ry:-26px}
:where([data-reveal=left]){--_rx:32px;--_ry:0px}
:where([data-reveal=right]){--_rx:-32px;--_ry:0px}
:where([data-reveal=scale]){--_ry:0px;--_rs:.92}
:where([data-reveal=fade]){--_ry:0px}
:where([data-reveal][data-revealed=in]){transition:opacity var(--reveal-duration,.7s) ${EASE} var(--_rd,0ms),translate var(--reveal-duration,.7s) ${EASE} var(--_rd,0ms),scale var(--reveal-duration,.7s) ${EASE} var(--_rd,0ms)}
:where([data-tilt]){transform-style:preserve-3d;will-change:transform}
@media print{:where([data-reveal]){opacity:1!important;translate:none!important;scale:none!important}}
`

const SELECTOR = '[data-reveal],[data-reveal-stagger],[data-tilt],[data-count]'
const TILT_SPRING: SpringConfig = { stiffness: 220, damping: 22, mass: 1 }

let styled = false
let revealer: IntersectionObserver | null = null
let counter: IntersectionObserver | null = null
const tilts = new WeakMap<HTMLElement, () => void>()
const counted = new WeakSet<HTMLElement>()
const staggered = new WeakSet<HTMLElement>()

function styles(): void {
  if (styled) return
  styled = true
  const style = document.createElement('style')
  style.textContent = CSS_TEXT
  document.head.appendChild(style)
}

function finish(element: HTMLElement): void {
  // 끝나면 transition을 뗀다: 남아 있으면 누름(press)이 매 프레임 쓰는 scale·translate가 늦게 따라온다
  if (element.getAttribute('data-revealed') === 'in') element.setAttribute('data-revealed', 'done')
}

function reveal(element: HTMLElement): void {
  if (element.hasAttribute('data-revealed')) return
  const delay = Number(element.getAttribute('data-reveal-delay')) || 0
  if (delay) element.style.setProperty('--_rd', `${delay}ms`)
  element.setAttribute('data-revealed', 'in')
  const done = (e: TransitionEvent) => {
    if (e.target !== element || e.propertyName !== 'translate') return
    element.removeEventListener('transitionend', done)
    finish(element)
  }
  element.addEventListener('transitionend', done)
  // transitionend가 오지 않는 경우(이미 제자리, 탭이 가려짐)에도 끝낸다
  setTimeout(() => finish(element), delay + 1200)
}

function watchReveal(element: HTMLElement): void {
  if (element.hasAttribute('data-revealed')) return
  // 유리를 품은 그릇은 흐리게 하지 않는다: 투명도가 1보다 작으면 그 안의 유리가 뒤 페이지를 못 본다
  if (!element.hasAttribute('data-glass') && element.querySelector('[data-glass],tobi-switch,tobi-slider,tobi-segmented,tobi-checkbox')) {
    element.setAttribute('data-reveal-solid', '')
  }
  if (!revealer) {
    element.setAttribute('data-revealed', 'done')
    return
  }
  revealer.observe(element)
}

function stagger(parent: HTMLElement): void {
  if (staggered.has(parent)) return
  staggered.add(parent)
  const step = Number(parent.getAttribute('data-reveal-stagger')) || 70
  const base = Number(parent.getAttribute('data-reveal-delay')) || 0
  let i = 0
  for (const child of parent.children) {
    if (!(child instanceof HTMLElement)) continue
    if (!child.hasAttribute('data-reveal')) child.setAttribute('data-reveal', '')
    if (!child.hasAttribute('data-reveal-delay')) child.setAttribute('data-reveal-delay', String(base + Math.min(i, 12) * step))
    i++
  }
}

function tilt(element: HTMLElement): void {
  if (tilts.has(element)) return
  const max = Number(element.getAttribute('data-tilt')) || 6
  const rx = new Spring(0, TILT_SPRING)
  const ry = new Spring(0, TILT_SPRING)
  const tick = (dt: number): boolean => {
    const a = rx.step(dt)
    const b = ry.step(dt)
    if (!a && !b && rx.value === 0 && ry.value === 0) {
      element.style.removeProperty('transform')
      return false
    }
    element.style.setProperty('transform', `perspective(900px) rotateX(${rx.value.toFixed(3)}deg) rotateY(${ry.value.toFixed(3)}deg)`)
    return a || b
  }
  const move = (e: PointerEvent) => {
    if (e.pointerType === 'touch' || prefersReducedMotion()) return
    const r = element.getBoundingClientRect()
    if (!r.width || !r.height) return
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
    // 빛을 따라 그릴 수 있게 포인터 자리를 넘긴다
    element.style.setProperty('--pointer-x', `${(x * 100).toFixed(1)}%`)
    element.style.setProperty('--pointer-y', `${(y * 100).toFixed(1)}%`)
    ry.target = (x - 0.5) * 2 * max
    rx.target = (0.5 - y) * 2 * max
    animate(tick)
  }
  const leave = () => {
    rx.target = ry.target = 0
    animate(tick)
  }
  element.addEventListener('pointermove', move, { passive: true })
  element.addEventListener('pointerleave', leave)
  tilts.set(element, () => {
    element.removeEventListener('pointermove', move)
    element.removeEventListener('pointerleave', leave)
    element.style.removeProperty('transform')
  })
}

const NUMBER = /-?\d[\d,]*(?:\.\d+)?/

function count(element: HTMLElement): void {
  if (counted.has(element)) return
  const text = element.textContent ?? ''
  const match = NUMBER.exec(text)
  if (!match) return
  counted.add(element)
  const raw = match[0]
  const target = Number(raw.replace(/,/g, ''))
  const decimals = raw.includes('.') ? raw.length - raw.indexOf('.') - 1 : 0
  const grouped = raw.includes(',')
  const head = text.slice(0, match.index)
  const tail = text.slice(match.index + raw.length)
  const format = (v: number) => {
    const fixed = v.toFixed(decimals)
    return head + (grouped ? fixed.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : fixed) + tail
  }
  const duration = (Number(element.getAttribute('data-count')) || 1400) / 1000
  let elapsed = 0
  element.textContent = format(0)
  animate((dt) => {
    elapsed += dt
    const t = Math.min(1, elapsed / duration)
    // easeOutExpo: 빨리 올라가 끝에서 느려진다
    const eased = t === 1 ? 1 : 1 - 2 ** (-10 * t)
    element.textContent = t === 1 ? text : format(target * eased)
    return t < 1
  })
}

function sync(element: HTMLElement): void {
  if (element.hasAttribute('data-reveal-stagger')) stagger(element)
  if (element.hasAttribute('data-reveal')) watchReveal(element)
  if (element.hasAttribute('data-tilt')) tilt(element)
  if (element.hasAttribute('data-count') && !counted.has(element)) {
    if (counter) counter.observe(element)
  }
}

function scan(node: Node): void {
  if (!(node instanceof Element)) return
  // 그릇을 먼저: stagger가 자식에게 data-reveal을 붙인 뒤에 자식을 본다
  if (node instanceof HTMLElement && node.matches('[data-reveal-stagger]')) stagger(node)
  for (const parent of node.querySelectorAll<HTMLElement>('[data-reveal-stagger]')) stagger(parent)
  if (node instanceof HTMLElement && node.matches(SELECTOR)) sync(node)
  for (const child of node.querySelectorAll<HTMLElement>(SELECTOR)) sync(child)
}

let observer: MutationObserver | null = null

/**
 * 움직임 속성을 켠다 (나중에 추가되는 요소 포함). 돌려받은 함수를 부르면 멈춘다.
 * - `data-reveal` (`up` 기본, `down`, `left`, `right`, `scale`, `fade`) + `data-reveal-delay="ms"`: 화면에 들어올 때 한 번 나타난다.
 * - `data-reveal-stagger="ms"`: 자식들을 차례로 나타낸다.
 * - `data-tilt="도"`: 포인터를 따라 기운다. `--pointer-x`·`--pointer-y`를 써서 빛을 그릴 수 있다.
 * - `data-count="ms"`: 화면에 들어오면 숫자를 0부터 센다.
 * `prefers-reduced-motion`이면 아무것도 숨기거나 움직이지 않는다.
 */
export function observeMotion(): () => void {
  if (typeof document === 'undefined' || typeof MutationObserver !== 'function') return () => {}
  if (observer) return stopMotion
  start()
  observer = new MutationObserver((records) => {
    for (const record of records) record.addedNodes.forEach(scan)
  })
  observer.observe(document, { subtree: true, childList: true })
  const all = () => scan(document.documentElement)
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', all, { once: true })
  else all()
  return stopMotion
}

/**
 * 요소 하나에만 움직임 속성을 켠다 (React 훅이 쓴다). 문서 전체를 지켜보지 않는다.
 * 돌려받은 함수를 부르면 그 요소의 관찰과 기울기를 뗀다.
 */
export function watchMotion(element: HTMLElement): () => void {
  if (typeof document === 'undefined') return () => {}
  start()
  scan(element)
  return () => {
    revealer?.unobserve(element)
    counter?.unobserve(element)
    tilts.get(element)?.()
    tilts.delete(element)
  }
}

/** 관찰자를 한 번만 만든다. 움직임을 줄이라는 설정이면 만들지 않는다: 그러면 아무것도 숨기지 않는다. */
function start(): void {
  if (revealer || prefersReducedMotion() || typeof IntersectionObserver !== 'function') return
  styles()
  document.documentElement.setAttribute('data-tobi-motion', '')
  revealer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        revealer?.unobserve(entry.target)
        reveal(entry.target as HTMLElement)
      }
    },
    { rootMargin: '0px 0px -6% 0px' },
  )
  counter = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      counter?.unobserve(entry.target)
      count(entry.target as HTMLElement)
    }
  })
}

function stopMotion(): void {
  observer?.disconnect()
  observer = null
  revealer?.disconnect()
  revealer = null
  counter?.disconnect()
  counter = null
  // 숨겨 둔 것이 남지 않게 한다
  if (typeof document !== 'undefined') document.documentElement.removeAttribute('data-tobi-motion')
}
