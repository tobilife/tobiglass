import type { ComponentProps, ReactElement } from 'react'

// 시험을 먼저 쓰려고 둔 빈 껍데기: 진짜 구현이 들어오기 전까지 행동 시험은 실패한다

export type InputGroupProps = ComponentProps<'div'>

export function InputGroup(props: InputGroupProps): ReactElement {
  return <div>{props.children}</div>
}

export type InputGroupAddonProps = ComponentProps<'div'>

export const InputGroupAddon = (props: InputGroupAddonProps): ReactElement => <div>{props.children}</div>
