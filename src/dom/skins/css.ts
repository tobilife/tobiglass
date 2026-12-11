/**
 * 겉모습 CSS는 그림자 DOM 문법으로 한 번만 쓴다: `&`가 `:host`, `&([checked])`가 `:host([checked])`.
 * 커스텀 요소는 `shadowCss()`로 그대로 쓰고, React 컴포넌트는 `src/react/css.ts`가 일반 DOM 선택자로 바꿔 쓴다.
 * 문자열을 통째로 두는 이유: 선택자를 끼워 넣으면 gzip이 덜 줄어든다.
 */
export const shadowCss = (css: string): string => css.replace(/&/g, ':host')
