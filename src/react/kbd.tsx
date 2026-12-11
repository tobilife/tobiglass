import { useMemo, type ComponentProps, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Tokens } from './tokens'

const K = '[data-tobi=kbd]'
// 템플릿 33·146의 키 표시: 고정폭 글꼴의 작은 키캡
const CSS = `${K}{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:1.9em;height:1.9em;padding:0 .45em;border-radius:.45em;font:600 .8em/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--tobi-ink);white-space:nowrap;vertical-align:.1em;--glass-tint:var(--tobi-well);--glass-shadow:inset 0 0 0 1px var(--tobi-edge),inset 0 -1.5px 0 var(--tobi-edge);--glass-bevel:4;--glass-depth:6;--glass-blur:2;background-color:var(--glass-tint);box-shadow:var(--glass-shadow)}[data-tobi=kbd-group]{display:inline-flex;align-items:center;gap:4px}@media (forced-colors:active){${K}{border:1px solid CanvasText}}`

export type KbdProps = ComponentProps<'kbd'> & {
  /** 유리로 그린다. 기본은 유리 없는 키캡: 키 표시는 작고 많다. */
  glass?: boolean | Partial<GlassOptions>
}

/** 누를 키 하나 (`<kbd>`). 동작이 없어 UI SDK를 쓰지 않는다. */
export function Kbd({ glass = false, ref, ...props }: KbdProps): ReactElement {
  const options = useMemo(() => (typeof glass === 'object' ? glass : {}), [glass])
  const local = useGlass<HTMLElement>(options)
  const merged = useMergedRef(ref, local)
  return (
    <>
      <Tokens />
      <Style name="kbd" css={CSS} />
      <kbd {...props} data-tobi="kbd" ref={glass ? merged : ref} />
    </>
  )
}

/** 함께 누르는 키들 (⌘ K). 안의 `Kbd`를 감싸는 `<kbd>`. */
export const KbdGroup = (props: ComponentProps<'kbd'>): ReactElement => <kbd {...props} data-tobi="kbd-group" />
