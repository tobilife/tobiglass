import type { ComponentProps, ReactElement, ReactNode } from 'react'

import type { FileInput, FileRejection } from './sdk/file-drop'

// 자리표시: 시험이 먼저 들어간다. 진짜 구현이 이 파일을 바꾼다 (모양도 동작도 아직 없다)

export type FileDropProps = Omit<ComponentProps<typeof FileInput>, 'children'> & {
  /** 자리 안의 안내. */
  prompt?: ReactNode
  /** 고르기 단추의 글. */
  button?: ReactNode
  /** 받는 종류와 크기 같은 도움말. */
  hint?: ReactNode
  /** 받지 않은 파일마다 보일 문장. */
  rejectionMessage?: (rejection: FileRejection) => string
}

export function FileDrop({ prompt, hint }: FileDropProps): ReactElement {
  return (
    <div>
      <p>{prompt}</p>
      <p>{hint}</p>
    </div>
  )
}
