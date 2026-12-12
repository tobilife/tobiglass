import type { ReactElement } from 'react'

import type { Slider as Root } from './sdk/range-slider'

// 시험을 먼저 쓰려고 둔 자리: 내보내는 이름과 타입만 진짜와 같다

type RootProps = Parameters<typeof Root<[number, number]>>[0]

export type RangeSliderProps = Omit<RootProps, 'orientation' | 'thumbAlignment' | 'children'> & {
  thumbLabels?: [string, string]
  names?: [string, string]
}

export function RangeSlider({ thumbLabels = ['Minimum', 'Maximum'] }: RangeSliderProps): ReactElement {
  return <div>{thumbLabels.join(' ')}</div>
}
