import type { IconData } from './types'

/**
 * tobiglass 아이콘 스타일.
 * - `line`: Lucide 의 선, 굵기 1.75 (크기가 바뀌어도 `absoluteStrokeWidth` 면 화면상 굵기가 같다).
 * - `duo`: 같은 선 뒤에 넓고 옅은 빛 번짐을 한 겹 더한다. 유리 안의 빛처럼 보인다. 필터 없이 그룹 투명도만 쓴다.
 * - 타일: `<tobi-icon tile>` 은 아이콘을 둥근 유리 타일에 얹는다 (`data-glass`: 라이브러리가 있으면 굴절).
 */
export type IconVariant = 'line' | 'duo'

export interface IconOptions {
  /** px 숫자나 CSS 길이. 기본 24 (`<tobi-icon>` 은 1em) */
  size?: number | string
  /** 선 굵기 (24 기준). 기본 1.75 */
  strokeWidth?: number
  /** 크기와 상관없이 화면에서 같은 굵기 */
  absoluteStrokeWidth?: boolean
  variant?: IconVariant
  /** 있으면 role="img" + aria-label, 없으면 aria-hidden */
  label?: string
  /** svg 의 class */
  class?: string
}

export const DEFAULT_STROKE = 1.75
const SVG_NS = 'http://www.w3.org/2000/svg'

const escapeAttr = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const px = (size: number | string) => (typeof size === 'number' ? `${size}` : size)

function strokeOf(options: IconOptions): number {
  const width = options.strokeWidth ?? DEFAULT_STROKE
  if (!options.absoluteStrokeWidth || typeof options.size !== 'number' || options.size <= 0) return width
  return (width * 24) / options.size
}

/** svg 안쪽: duo 면 번짐 한 겹을 뒤에 깐다 */
export function iconInner(icon: IconData, options: IconOptions = {}): string {
  const body = icon[1]
  if (options.variant !== 'duo') return body
  const halo = +(strokeOf(options) + 2.75).toFixed(3)
  return `<g opacity=".22" stroke-width="${halo}">${body}</g>${body}`
}

/** 아이콘을 SVG 문자열로 (서버 렌더링, innerHTML, 정적 HTML). */
export function iconSvg(icon: IconData, options: IconOptions = {}): string {
  const size = px(options.size ?? 24)
  const label = options.label
  const a11y = label ? ` role="img" aria-label="${escapeAttr(label)}"` : ' aria-hidden="true"'
  const cls = `tobi-icon tobi-icon-${icon[0]}${options.class ? ` ${escapeAttr(options.class)}` : ''}`
  return (
    `<svg xmlns="${SVG_NS}" class="${cls}" width="${escapeAttr(size)}" height="${escapeAttr(size)}" viewBox="0 0 24 24"` +
    ` fill="none" stroke="currentColor" stroke-width="${+strokeOf(options).toFixed(3)}" stroke-linecap="round"` +
    ` stroke-linejoin="round"${a11y} focusable="false">${iconInner(icon, options)}</svg>`
  )
}

/** 아이콘을 DOM 요소로. */
export function icon(data: IconData, options: IconOptions = {}): SVGSVGElement {
  const template = document.createElement('template')
  template.innerHTML = iconSvg(data, options)
  return template.content.firstElementChild as SVGSVGElement
}

// ── 이름으로 찾기: <tobi-icon name="…"> ───────────────────────────────────────────

const registry = new Map<string, IconData>()
const aliasMap = new Map<string, string>()
const listeners = new Set<() => void>()

/**
 * `<tobi-icon name>` 이 쓸 아이콘을 등록한다. 등록한 것만 번들에 들어간다:
 * `registerIcons({ ArrowRight, Check })`. 처음 부르면 `<tobi-icon>` 을 정의한다.
 */
export function registerIcons(icons: Record<string, IconData> | readonly IconData[], aliases?: Readonly<Record<string, string>>): void {
  for (const data of Array.isArray(icons) ? icons : Object.values(icons)) {
    if (Array.isArray(data) && typeof data[0] === 'string' && typeof data[1] === 'string') registry.set(data[0], data as unknown as IconData)
  }
  if (aliases) for (const [from, to] of Object.entries(aliases)) aliasMap.set(from, to)
  defineIconElement()
  for (const listener of listeners) listener()
}

/** 등록된 아이콘을 이름(옛 이름 포함)으로 찾는다. */
export function findIcon(name: string): IconData | undefined {
  return registry.get(name) ?? registry.get(aliasMap.get(name) ?? '')
}

/** 등록된 아이콘 이름들 */
export const iconNames = (): string[] => [...registry.keys()]

const Base: typeof HTMLElement =
  typeof HTMLElement === 'undefined' ? (class {} as unknown as typeof HTMLElement) : HTMLElement

const STYLE = `
:host{display:inline-flex;align-items:center;justify-content:center;inline-size:var(--tobi-icon-size,1em);block-size:var(--tobi-icon-size,1em);flex:none;vertical-align:-.125em;line-height:0;color:inherit}
:host([hidden]){display:none}
:host([tile]){--tobi-icon-tile:calc(var(--tobi-icon-size,1em)*2);inline-size:var(--tobi-icon-tile);block-size:var(--tobi-icon-tile);border-radius:var(--tobi-icon-radius,32%);vertical-align:middle}
svg{inline-size:var(--tobi-icon-size,1em);block-size:var(--tobi-icon-size,1em);overflow:visible}
`

const warned = new Set<string>()

/**
 * `<tobi-icon name="arrow-right" size="20" variant="duo" label="Next" tile>`.
 * 이름은 kebab-case (Lucide 이름). 크기는 기본 1em (글자 크기를 따른다) 또는 `size` (px 또는 CSS 길이).
 * `tile` 은 아이콘을 둥근 타일에 얹고 `data-glass` 를 붙인다 (tobiglass/auto 가 있으면 유리가 된다).
 */
export class TobiIcon extends Base {
  static observedAttributes = ['name', 'size', 'stroke', 'variant', 'label', 'absolute', 'tile']
  #root: ShadowRoot | null = null
  #painted = ''
  readonly #repaint = () => this.#paint()

  connectedCallback(): void {
    if (!this.#root) {
      this.#root = this.attachShadow({ mode: 'open' })
      const style = document.createElement('style')
      style.textContent = STYLE
      this.#root.append(style, document.createElement('span'))
    }
    listeners.add(this.#repaint)
    this.#paint()
  }

  disconnectedCallback(): void {
    listeners.delete(this.#repaint)
  }

  attributeChangedCallback(): void {
    if (this.isConnected) this.#paint()
  }

  #paint(): void {
    const root = this.#root
    if (!root) return
    const name = this.getAttribute('name') ?? ''
    const data = findIcon(name)
    const sizeAttr = this.getAttribute('size')
    const size = sizeAttr && /^\d+(\.\d+)?$/.test(sizeAttr) ? Number(sizeAttr) : sizeAttr || undefined
    if (size !== undefined) this.style.setProperty('--tobi-icon-size', typeof size === 'number' ? `${size}px` : size)
    else this.style.removeProperty('--tobi-icon-size')
    const label = this.getAttribute('label')
    if (label) {
      this.setAttribute('role', 'img')
      this.setAttribute('aria-label', label)
      this.removeAttribute('aria-hidden')
    } else {
      this.removeAttribute('role')
      this.removeAttribute('aria-label')
      this.setAttribute('aria-hidden', 'true')
    }
    if (this.hasAttribute('tile') && !this.hasAttribute('data-glass')) this.setAttribute('data-glass', '')
    const stroke = Number(this.getAttribute('stroke'))
    const variant = this.getAttribute('variant') === 'duo' ? 'duo' : 'line'
    const options: IconOptions = {
      size: '100%',
      strokeWidth: Number.isFinite(stroke) && stroke > 0 ? stroke : undefined,
      variant,
    }
    if (this.hasAttribute('absolute') && typeof size === 'number') {
      options.strokeWidth = ((options.strokeWidth ?? DEFAULT_STROKE) * 24) / size
    }
    // 바뀐 것이 없으면 그대로 둔다 (속성 하나 바꿀 때마다 다시 그리지 않게)
    const key = data ? `${data[0]}|${options.strokeWidth}|${variant}` : `?${name}`
    if (key === this.#painted) return
    this.#painted = key
    const slot = root.lastElementChild as HTMLElement
    if (!data) {
      slot.innerHTML = ''
      this.toggleAttribute('data-missing', true)
      if (name && registry.size && !warned.has(name)) {
        warned.add(name)
        console.warn(`<tobi-icon>: no icon named "${name}". Register it with registerIcons().`)
      }
      return
    }
    this.removeAttribute('data-missing')
    slot.innerHTML = iconSvg(data, options).replace(' aria-hidden="true"', '')
  }
}

/** `<tobi-icon>` 정의 (registerIcons 가 부른다). */
export function defineIconElement(): void {
  if (typeof customElements === 'undefined' || customElements.get('tobi-icon')) return
  customElements.define('tobi-icon', TobiIcon)
}

declare global {
  interface HTMLElementTagNameMap {
    'tobi-icon': TobiIcon
  }
}
