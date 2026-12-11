import { useMemo, type ComponentProps, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Tokens } from './tokens'

const B = '[data-tobi=badge]'
// 색 하나(--_c)로 글자와 옅은 바탕을 함께 정한다. 유리를 켜면 같은 바탕이 유리 틴트가 된다
// 글자는 그 색에 잉크를 섞어 쓴다: 제 옅은 바탕 위에서 12px 글자가 4.5:1을 넘게 (라이트는 더 짙게, 다크는 더 밝게)
const CSS = `${B}{--_c:var(--tobi-soft);display:inline-flex;align-items:center;gap:6px;box-sizing:border-box;height:24px;padding:0 10px;border-radius:999px;font-size:12px;font-weight:700;line-height:1;white-space:nowrap;vertical-align:middle;color:color-mix(in srgb,var(--_c) 70%,var(--tobi-ink));--glass-tint:color-mix(in srgb,var(--_c) 16%,transparent);--glass-shadow:inset 0 0 0 1px color-mix(in srgb,var(--_c) 24%,transparent);--glass-bevel:6;--glass-depth:10;--glass-blur:3;background-color:var(--glass-tint);box-shadow:var(--glass-shadow)}${B}[data-tone=accent]{--_c:var(--tobi-accent)}${B}[data-tone=success]{--_c:var(--tobi-success)}${B}[data-tone=warning]{--_c:var(--tobi-warning)}${B}[data-tone=danger]{--_c:var(--tobi-danger)}@media (forced-colors:active){${B}{border:1px solid CanvasText}}`

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger'

export type BadgeProps = ComponentProps<'span'> & {
  /** 색. 기본 `neutral`. */
  tone?: BadgeTone
  /** 유리로 그린다. 기본은 유리 없는 옅은 알약: 배지는 작고 많아서 유리 예산을 아낀다. */
  glass?: boolean | Partial<GlassOptions>
}

/** 상태나 개수를 알리는 작은 알약 (템플릿의 `.tag`, `.pill`). 동작이 없어 UI SDK를 쓰지 않는다. */
export function Badge({ tone = 'neutral', glass = false, ref, ...props }: BadgeProps): ReactElement {
  const options = useMemo(() => (typeof glass === 'object' ? glass : {}), [glass])
  const local = useGlass<HTMLSpanElement>(options)
  const merged = useMergedRef(ref, local)
  return (
    <>
      <Tokens />
      <Style name="badge" css={CSS} />
      <span {...props} data-tobi="badge" data-tone={tone} ref={glass ? merged : ref} />
    </>
  )
}
