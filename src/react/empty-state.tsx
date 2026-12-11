import { createElement, useMemo, type ComponentProps, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Tokens } from './tokens'

const E = '[data-tobi=empty-state]'
const CSS = `${E}{box-sizing:border-box;display:grid;justify-items:center;align-content:center;gap:8px;min-width:0;padding:40px 28px;text-align:center;color:var(--tobi-ink)}${E}[data-glass]{border-radius:var(--empty-state-radius,28px);--glass-tint:var(--tobi-panel);--glass-blur:14;--glass-bevel:18;--glass-depth:26;--glass-shadow:inset 0 0 0 1px var(--tobi-line);background-color:var(--glass-tint);box-shadow:var(--glass-shadow)}[data-tobi=empty-state-icon]{display:grid;place-items:center;width:64px;height:64px;margin-bottom:8px;border-radius:20px;color:var(--tobi-soft);background:color-mix(in srgb,var(--tobi-ink) 7%,transparent)}[data-tobi=empty-state-icon] svg{width:32px;height:32px}[data-tobi=empty-state-title]{margin:0;font-size:19px;font-weight:700;letter-spacing:-.015em;line-height:1.25;text-wrap:balance}[data-tobi=empty-state-description]{margin:0;max-width:34ch;color:var(--tobi-soft);font-size:15px;line-height:1.5;text-wrap:pretty}[data-tobi=empty-state-actions]{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:12px}@media (forced-colors:active){[data-tobi=empty-state-icon]{border:1px solid CanvasText}}`

export type EmptyStateProps = ComponentProps<'div'> & {
  /** 유리판 위에 그린다. 기본 꺼짐. */
  glass?: boolean | Partial<GlassOptions>
}

/** 빈 목록이 하는 말: 그림, 제목, 한 문장, 채우는 동작. 동작이 없어 UI SDK를 쓰지 않는다. */
export function EmptyState({ glass = false, ref, ...props }: EmptyStateProps): ReactElement {
  const options = useMemo(() => (typeof glass === 'object' ? glass : {}), [glass])
  const local = useGlass<HTMLDivElement>(options)
  const merged = useMergedRef(ref, local)
  return (
    <>
      <Tokens />
      <Style name="empty-state" css={CSS} />
      <div {...props} data-tobi="empty-state" data-glass={glass ? '' : undefined} ref={glass ? merged : ref} />
    </>
  )
}

/** 그림. 꾸밈이라 읽는 프로그램에는 숨긴다. */
export const EmptyStateIcon = (props: ComponentProps<'div'>): ReactElement => <div aria-hidden="true" {...props} data-tobi="empty-state-icon" />

/** 제목. 기본 `<h3>`; 페이지 개요에 맞게 `level`을 준다. */
export const EmptyStateTitle = ({ level = 3, ...props }: ComponentProps<'h3'> & { level?: 1 | 2 | 3 | 4 | 5 | 6 }): ReactElement =>
  createElement(`h${level}`, { ...props, 'data-tobi': 'empty-state-title' })

/** 한 문장. */
export const EmptyStateDescription = (props: ComponentProps<'p'>): ReactElement => <p {...props} data-tobi="empty-state-description" />

/** 단추 줄. */
export const EmptyStateActions = (props: ComponentProps<'div'>): ReactElement => <div {...props} data-tobi="empty-state-actions" />
