// 컴포넌트 서버 렌더 시험이 함께 쓰는 것.
import { createElement as h, type ReactElement } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, vi } from 'vitest'

/** React가 서버 렌더에서 내는 경고(키, 잘못된 속성, 수화 불일치 원인)를 실패로 본다. 파일마다 한 번 부른다. */
export function failOnReactWarnings(): void {
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
  afterEach(() => {
    expect(errors).not.toHaveBeenCalled()
    errors.mockClear()
  })
}

/** 문서 하나로 렌더한다: React 19가 스타일을 <head>로 올린다. */
export const page = (...body: ReactElement[]): string => renderToString(h('html', null, h('head'), h('body', null, ...body)))

/** <body> 안쪽만. */
export const body = (...nodes: ReactElement[]): string => page(...nodes).replace(/^.*<body>|<\/body>.*$/gs, '')

/** 여는 태그 하나를 찾아 그 속성을 돌려준다 (`data-tobi="alert"` 같은 표시로 찾는다). */
export function attrsOf(html: string, marker: string): Record<string, string> {
  const tag = html.match(new RegExp(`<[a-z0-9-]+[^>]*${marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^>]*>`))
  if (!tag) throw new Error(`no tag with ${marker} in ${html}`)
  // HTML 속성 이름은 대소문자를 가리지 않는다. React는 autoComplete, maxLength처럼 낙타 표기로 쓰므로 브라우저처럼 소문자로 읽는다
  return Object.fromEntries([...tag[0].matchAll(/([a-zA-Z:-]+)(?:="([^"]*)")?/g)].slice(1).map((m) => [m[1]!.toLowerCase(), m[2] ?? '']))
}

/** 태그 이름 */
export function tagOf(html: string, marker: string): string {
  const tag = html.match(new RegExp(`<([a-z0-9-]+)[^>]*${marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`))
  if (!tag) throw new Error(`no tag with ${marker}`)
  return tag[1]!
}

/** 몇 번 나오는가 */
export const count = (html: string, text: string): number => html.split(text).length - 1
