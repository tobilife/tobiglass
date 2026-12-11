import type { ComponentProps, CSSProperties, ReactElement } from 'react'

import type { Input } from './sdk/search-field'

// 시험을 먼저 쓰려고 둔 빈 껍데기: 진짜 구현이 들어오기 전까지 행동 시험은 실패한다

export type SearchFieldProps = Omit<ComponentProps<typeof Input>, 'type' | 'className' | 'style'> & {
  /** 지우기 단추의 이름. 기본 "Clear search". */
  clearLabel?: string
  /** 바깥 우물에 붙는다. 나머지 속성은 입력 칸으로 간다. */
  className?: string
  /** 바깥 우물에 붙는다 (너비 같은 것). */
  style?: CSSProperties
}

export function SearchField(_props: SearchFieldProps): ReactElement {
  return <div />
}
