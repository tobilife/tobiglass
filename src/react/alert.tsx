import { useMemo, type ComponentProps, type ReactElement, type ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Tokens } from './tokens'
import { CloseIcon, dismissCss, ToneIcon, toneCss, type Tone } from './tones'

export type { Tone }

const A = '[data-tobi=alert]'
// 색조 하나(--_c)가 아이콘 색, 옅은 바탕, 테두리를 함께 정한다. 유리를 켜면 같은 바탕이 유리 틴트가 된다
const CSS = `${toneCss(A)}${A}{box-sizing:border-box;display:flex;align-items:flex-start;gap:12px;min-width:0;padding:14px 16px;border-radius:var(--alert-radius,18px);color:var(--tobi-ink);font-size:15px;line-height:1.45;text-align:start;--glass-tint:color-mix(in srgb,var(--_c) 12%,var(--tobi-panel));--glass-blur:10;--glass-bevel:12;--glass-depth:18;--glass-shadow:inset 0 0 0 1px color-mix(in srgb,var(--_c) 32%,transparent),0 10px 28px -20px rgb(0 0 0/.45);background-color:var(--glass-tint);box-shadow:var(--glass-shadow)}[data-tobi=alert-icon]{flex:none;display:grid;width:22px;height:22px;margin-top:-.5px;color:color-mix(in srgb,var(--_c) 85%,var(--tobi-ink))}[data-tobi=alert-icon] svg{width:100%;height:100%}[data-tobi=alert-body]{flex:1;min-width:0;display:grid;gap:2px}[data-tobi=alert-title]{font-weight:650;letter-spacing:-.01em}[data-tobi=alert-description]{color:var(--tobi-soft)}[data-tobi=alert-actions]{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}${dismissCss('[data-tobi=alert-dismiss]')}@media (prefers-reduced-transparency:reduce){${A}{--glass-tint:color-mix(in srgb,var(--_c) 12%,Canvas)}}@media (forced-colors:active){${A}{border:1px solid CanvasText}}`

export type AlertProps = ComponentProps<'div'> & {
  /** 색, 아이콘, 얼마나 급히 알릴지. 기본 `info`. */
  tone?: Tone
  /** `false`면 이미 페이지에 있는 안내(note)로 둔다: 읽는 프로그램이 끼어들어 읽지 않는다. */
  live?: boolean
  /** 직접 그린 아이콘, 또는 `false`로 없앤다. */
  icon?: ReactNode | false
  /** 주면 닫기 단추가 생긴다. 닫아서 이것을 지우면 초점을 받던 단추도 사라지므로, 다음 초점 자리로 옮겨 준다. */
  onDismiss?: () => void
  /** 닫기 단추 이름. 기본 "Dismiss". */
  dismissLabel?: string
  /** 유리로 그린다. 기본은 옅은 색 판. */
  glass?: boolean | Partial<GlassOptions>
}

/**
 * 페이지 안의 알림: 일어난 일과 할 일. 경고와 오류는 alert로 끼어들고, 나머지는 status로 조용히 알린다.
 * 동작이 없어 UI SDK를 쓰지 않는다.
 */
export function Alert({ tone = 'info', live = true, icon, onDismiss, dismissLabel = 'Dismiss', glass = false, children, ref, ...props }: AlertProps): ReactElement {
  const options = useMemo(() => (typeof glass === 'object' ? glass : {}), [glass])
  const local = useGlass<HTMLDivElement>(options)
  const merged = useMergedRef(ref, local)
  const role = !live ? 'note' : tone === 'danger' || tone === 'warning' ? 'alert' : 'status'
  return (
    <>
      <Tokens />
      <Style name="alert" css={CSS} />
      <div role={role} {...props} data-tobi="alert" data-tone={tone} ref={glass ? merged : ref}>
        {icon !== false && (
          <span data-tobi="alert-icon" aria-hidden="true">
            {icon ?? <ToneIcon tone={tone} />}
          </span>
        )}
        <div data-tobi="alert-body">{children}</div>
        {/* 닫기는 맨 뒤: 본문과 동작을 읽은 다음에 닿는다 */}
        {onDismiss && (
          <button type="button" data-tobi="alert-dismiss" aria-label={dismissLabel} onClick={onDismiss}>
            <CloseIcon />
          </button>
        )}
      </div>
    </>
  )
}

/** 한 줄 제목. */
export const AlertTitle = (props: ComponentProps<'div'>): ReactElement => <div {...props} data-tobi="alert-title" />

/** 무슨 일인지, 무엇을 하면 되는지. */
export const AlertDescription = (props: ComponentProps<'div'>): ReactElement => <div {...props} data-tobi="alert-description" />

/** 단추 줄. */
export const AlertActions = (props: ComponentProps<'div'>): ReactElement => <div {...props} data-tobi="alert-actions" />
