import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { ImageCropper as Root } from './sdk/image-cropper'

export { cropImage, type CropImageOptions } from './sdk/image-cropper'

type RootProps = ComponentProps<typeof Root>

export type ImageCropperProps = Omit<RootProps, 'children' | 'mode'> & {
  /** 그림의 대체 글. 꼭 준다. */
  alt: string
  /** 폼 이름. 자르기를 JSON(`{"x","y","width","height","rotation","flipX","flipY"}`)으로 보낸다. */
  name?: string
  /** 확대 막대를 그린다. 기본 켜짐. */
  zoom?: boolean
  /** 모서리 손잡이 유리. `false`면 흰 점. */
  glass?: Partial<GlassOptions> | false
}

// 자리표시: 시험이 먼저 실패하도록 겉만 둔다. 진짜 구현이 이 파일을 대신한다
export function ImageCropper({ alt }: ImageCropperProps): ReactElement {
  return <div data-tobi="image-cropper">{alt}</div>
}
