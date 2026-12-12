import { TOKENS } from '../dom/skins/tokens'

type Root = Document | ShadowRoot

const sheets = new Map<string, CSSStyleSheet | null>()
const placed = new WeakMap<Root, Set<string>>()

/**
 * 그림자 DOM 밖(페이지의 자식 요소)을 꾸미는 CSS를 요소가 놓인 루트에 한 번만 넣는다.
 * 목록의 항목처럼 그룹 안 깊이 있는 자식은 `::slotted()`가 닿지 않아서 이렇게 한다.
 * `@layer base` 안이다: 페이지의 레이어 없는 CSS가 언제나 이긴다 (filter.ts의 유리 기본 스타일과 같은 층).
 */
export function adoptCss(root: Root, key: string, css: string): void {
  let done = placed.get(root)
  if (!done) placed.set(root, (done = new Set()))
  if (done.has(key)) return
  done.add(key)
  const text = `@layer base{${css}}`
  let sheet = sheets.get(key)
  if (sheet === undefined) {
    try {
      sheet = new CSSStyleSheet()
      sheet.replaceSync(text)
    } catch {
      sheet = null
    }
    sheets.set(key, sheet)
  }
  if (sheet && 'adoptedStyleSheets' in root) {
    try {
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet]
      return
    } catch {
      // 다른 문서(iframe)의 루트에는 이 문서에서 만든 시트를 붙일 수 없다: 아래 <style>로 넣는다
    }
  }
  // instanceof Document는 다른 문서(iframe)의 루트에서 거짓이다: 노드 종류로 가린다
  const isDoc = root.nodeType === 9
  const doc = isDoc ? (root as Document) : (root.ownerDocument as Document)
  const style = doc.createElement('style')
  style.textContent = text
  ;(isDoc ? (doc.head ?? doc.documentElement) : root).appendChild(style)
}

/** 요소가 놓인 루트(문서나 그림자 루트). 연결된 요소에서만 부른다. */
export const rootOf = (element: HTMLElement): Root => element.getRootNode() as Root

/**
 * 색 토큰(`--tobi-ink`, `--tobi-accent` …)을 문서에 한 번 넣는다. `:where(:root)`라 페이지가 같은 이름을 정하면 그쪽이 이긴다.
 * React 컴포넌트는 `<Tokens />`로 같은 CSS를 넣는다: 둘이 한 페이지에 있어도 값이 같다.
 */
export const adoptTokens = (element: HTMLElement): void => adoptCss(element.ownerDocument, 'tokens', TOKENS)
