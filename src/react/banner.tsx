import { useMemo, type ComponentProps, type ReactElement, type ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Tokens } from './tokens'
import { CloseIcon, dismissCss, ToneIcon, toneCss, type Tone } from './tones'

const B = '[data-tobi=banner]'
const CSS = `${toneCss(B)}${B}{box-sizing:border-box;display:flex;align-items:center;gap:12px;width:100%;min-height:48px;padding:10px 12px 10px 16px;padding-inline:16px 12px;border-radius:var(--banner-radius,16px);color:var(--tobi-ink);font-size:14.5px;line-height:1.4;--glass-tint:color-mix(in srgb,var(--_c) 14%,var(--tobi-panel));--glass-blur:16;--glass-bevel:12;--glass-depth:18;--glass-shadow:inset 0 0 0 1px color-mix(in srgb,var(--_c) 28%,transparent),0 10px 30px -18px rgb(0 0 0/.45);background-color:var(--glass-tint);box-shadow:var(--glass-shadow)}${B}[data-sticky]{position:sticky;top:var(--banner-top,0);z-index:20}[data-tobi=banner-icon]{flex:none;display:grid;width:20px;height:20px;color:color-mix(in srgb,var(--_c) 85%,var(--tobi-ink))}[data-tobi=banner-icon] svg{width:100%;height:100%}[data-tobi=banner-content]{flex:1;min-width:0}[data-tobi=banner-content] a{color:inherit;font-weight:600;text-underline-offset:3px;border-radius:4px}[data-tobi=banner-content] a:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px}${dismissCss('[data-tobi=banner-dismiss]')}@media (prefers-reduced-transparency:reduce){${B}{--glass-tint:color-mix(in srgb,var(--_c) 14%,Canvas)}}@media (forced-colors:active){${B}{border:1px solid CanvasText}}`

export type BannerProps = ComponentProps<'section'> & {
  /** 영역 이름. 기본 "Announcement". */
  label?: string
  /** 색과 아이콘. 기본 `info`. */
  tone?: Tone
  /** 직접 그린 아이콘, 또는 `false`로 없앤다. */
  icon?: ReactNode | false
  /** 주면 닫기 단추가 생긴다. 닫아서 이것을 지우면 초점을 받던 단추도 사라지므로, 다음 초점 자리로 옮겨 준다. */
  onDismiss?: () => void
  /** 닫기 단추 이름. 기본 "Dismiss". */
  dismissLabel?: string
  /** 페이지를 내려도 위에 붙어 있다. */
  sticky?: boolean
  /** 유리로 그린다. 기본은 옅은 색 띠. */
  glass?: boolean | Partial<GlassOptions>
}

/**
 * 앱 전체에 대한 안내 띠: 새 요금제, 점검, 끝나 가는 체험판. 이름 있는 영역(region)이라 읽는 프로그램이 바로 갈 수 있다.
 * 동작이 없어 UI SDK를 쓰지 않는다.
 */
export function Banner({ label = 'Announcement', tone = 'info', icon, onDismiss, dismissLabel = 'Dismiss', sticky = false, glass = false, children, ref, ...props }: BannerProps): ReactElement {
  const options = useMemo(() => (typeof glass === 'object' ? glass : {}), [glass])
  const local = useGlass<HTMLElement>(options)
  const merged = useMergedRef(ref, local)
  return (
    <>
      <Tokens />
      <Style name="banner" css={CSS} />
      <section aria-label={label} {...props} data-tobi="banner" data-tone={tone} data-sticky={sticky ? '' : undefined} ref={glass ? merged : ref}>
        {icon !== false && (
          <span data-tobi="banner-icon" aria-hidden="true">
            {icon ?? <ToneIcon tone={tone} />}
          </span>
        )}
        <div data-tobi="banner-content">{children}</div>
        {onDismiss && (
          <button type="button" data-tobi="banner-dismiss" aria-label={dismissLabel} onClick={onDismiss}>
            <CloseIcon />
          </button>
        )}
      </section>
    </>
  )
}
