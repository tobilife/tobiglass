import { createElement, Fragment, useCallback, useRef, type ReactElement, type ReactNode, type Ref, type RefCallback } from 'react'

/**
 * `src/dom/skins/`의 CSS(그림자 DOM 문법)를 일반 DOM 선택자로 바꾼다.
 * `&`는 `[data-tobi=이름]`, 상태 속성은 UI SDK의 `data-*`, `::slotted(…)`은 `item` 선택자가 된다.
 */
export function lightCss(css: string, name: string, item = ''): string {
  const root = `[data-tobi=${name}]`
  return css
    .replace(/\[(checked|disabled|indeterminate)\]/g, '[data-$1]')
    .replace(/::slotted\(\*?((?:[^()]|\([^()]*\))*)\)/g, (_, state: string) => `${root} ${item}${state}`)
    .replace(/&\(((?:[^()]|\([^()]*\))*)\)/g, (_, state: string) => root + state)
    .replace(/&/g, root)
}

/**
 * 컴포넌트의 스타일시트. React 19가 `<head>`로 올리고 같은 `href`는 한 번만 넣는다.
 * 서버 렌더에도 들어가므로 스크립트가 붙기 전부터 모양이 맞다.
 */
export const Style = ({ name, css }: { name: string; css: string }): ReactElement =>
  createElement('style', { href: `tobiglass-${name}`, precedence: 'tobiglass' }, css)

/** 버튼 모양을 지운다: UI SDK의 뿌리는 진짜 `<button>`이다. */
export const RESET = '{padding:0;margin:0;border:0;background:none;font:inherit;color:inherit;appearance:none}'

/** 여러 ref를 하나로. 받은 ref 목록이 그대로면 같은 함수를 돌려준다. */
export function useMergedRef<T>(...refs: Array<Ref<T> | undefined>): RefCallback<T> {
  const latest = useRef(refs)
  latest.current = refs
  return useCallback((node: T | null) => {
    for (const ref of latest.current) {
      if (typeof ref === 'function') ref(node)
      else if (ref) (ref as { current: T | null }).current = node
    }
  }, [])
}

/** UI SDK의 children은 상태를 받는 함수일 수도 있다: 우리 조각을 앞에 두고 그대로 넘긴다. */
export function withParts<State>(parts: ReactNode, children: ReactNode | ((state: State) => ReactNode)): ReactNode | ((state: State) => ReactNode) {
  // 배열 대신 Fragment에 따로 넘긴다: 배열이면 React가 key를 달라고 한다
  if (typeof children === 'function') return (state: State) => createElement(Fragment, null, parts, children(state))
  return createElement(Fragment, null, parts, children)
}

/** 옵션 객체를 매 렌더 새로 만들어도 같은 값이면 effect가 다시 돌지 않게 한다. */
export const keyOf = (value: unknown): string => JSON.stringify(value ?? null)
