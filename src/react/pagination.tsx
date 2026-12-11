import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { Pagination as Root } from './sdk/pagination'

// 자리 표시: 시험을 먼저 쓴다. 진짜 구현이 이 파일을 바꾼다
type RootProps = ComponentProps<typeof Root>

export type PaginationProps = Omit<RootProps, 'children'> & {
  label?: string
  previousLabel?: string
  nextLabel?: string
  getPageLabel?: (page: number) => string
  glass?: boolean | Partial<GlassOptions>
}

export function Pagination({ label, previousLabel, nextLabel, getPageLabel, glass, ...props }: PaginationProps): ReactElement {
  void [label, previousLabel, nextLabel, getPageLabel, glass, props]
  return <div />
}
