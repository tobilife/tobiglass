import type { ComponentProps, ReactElement } from 'react'

import type { Rating as Root } from './sdk/rating'

// 시험을 먼저 쓰려고 둔 빈 껍데기: 진짜 구현이 들어오기 전까지 행동 시험은 실패한다

export type RatingProps = Omit<ComponentProps<typeof Root>, 'children'>

export function Rating(_props: RatingProps): ReactElement {
  return <div />
}
