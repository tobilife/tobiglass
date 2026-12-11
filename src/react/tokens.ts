import type { ReactElement, ReactNode } from 'react'

import { TOKENS } from '../dom/skins/tokens'
import { Style } from './parts'

// parts.ts와 나눈 이유: 토큰을 쓰지 않는 컴포넌트(switch, slider …)의 청크에 토큰 CSS가 섞이지 않게 한다

/** 템플릿 색 토큰(`--tobi-ink`, `--tobi-accent` …). 여러 컴포넌트가 함께 쓰고, React가 한 번만 넣는다. */
export const Tokens = (): ReactElement => Style({ name: 'tokens', css: TOKENS })

/** UI SDK의 children이 상태 함수여도 그 결과를 `wrap`으로 감싼다. */
export function mapChildren<State>(children: ReactNode | ((state: State) => ReactNode), wrap: (node: ReactNode) => ReactNode): ReactNode | ((state: State) => ReactNode) {
  return typeof children === 'function' ? (state: State) => wrap(children(state)) : wrap(children)
}
