import { useMemo, type ComponentProps, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Tokens } from './tokens'
import { Pagination as Root, PaginationEllipsis, PaginationItem, PaginationLink, PaginationList, PaginationNext, PaginationPrevious } from './sdk/pagination'

const N = '[data-tobi=pagination]'
const P = ':is([data-tobi=pagination-page],[data-tobi=pagination-step])'
// 쪽과 이전·다음은 모두 44px 알약. 지금 쪽은 강조색 면이고 aria-current로 읽는다.
// 갈매기표는 그림이라 글자 방향에 따라 스스로 뒤집히지 않는다: RTL에서 우리가 뒤집는다
const CSS = `${N}{display:inline-block;color:var(--tobi-ink);font-size:15px;line-height:1;font-variant-numeric:tabular-nums}${N}[data-glass]{padding:4px;border-radius:999px;--glass-tint:var(--tobi-tint);--glass-bevel:10;--glass-depth:16;--glass-blur:8;--glass-shadow:inset 0 0 0 1px var(--tobi-line);background-color:var(--glass-tint);box-shadow:var(--glass-shadow)}[data-tobi=pagination-list]{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:0;padding:0;list-style:none}[data-tobi=pagination-list]>li{display:flex}${P}{appearance:none;box-sizing:border-box;display:inline-grid;place-items:center;min-width:44px;height:44px;margin:0;padding:0 10px;border:0;border-radius:999px;background:transparent;color:inherit;font:inherit;text-decoration:none;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color var(--tobi-dur-1,.15s),transform var(--tobi-dur-1,.15s)}${P}:hover{background:color-mix(in srgb,var(--tobi-ink) 8%,transparent)}${P}:active{transform:scale(.94)}${P}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px}[data-tobi=pagination-page][aria-current=page]{background:var(--tobi-accent);color:var(--tobi-on-accent);font-weight:650}[data-tobi=pagination-step][aria-disabled=true]{opacity:.4;cursor:default;background:transparent;transform:none}[data-tobi=pagination-step] svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}[data-tobi=pagination-step]:dir(rtl) svg{transform:scaleX(-1)}[data-tobi=pagination-ellipsis]{display:inline-grid;place-items:center;min-width:28px;height:44px;color:var(--tobi-soft);letter-spacing:.05em}@media (prefers-reduced-motion:reduce){${P}{transition:none}${P}:active{transform:none}}@media (forced-colors:active){[data-tobi=pagination-page][aria-current=page]{forced-color-adjust:none;background:Highlight;color:HighlightText}${P}:focus-visible{outline-color:Highlight}}`

type RootProps = ComponentProps<typeof Root>

export type PaginationProps = Omit<RootProps, 'children'> & {
  /** 영역 이름. 기본 "Pagination". */
  label?: string
  /** 이전 단추 이름. 기본 "Previous page". */
  previousLabel?: string
  /** 다음 단추 이름. 기본 "Next page". */
  nextLabel?: string
  /** 쪽마다 읽는 이름. 기본 "Page 3". 보이는 숫자가 이름 안에 들어 있어야 한다. */
  getPageLabel?: (page: number) => string
  /** 유리 알약 안에 그린다. 기본 꺼짐. */
  glass?: boolean | Partial<GlassOptions>
}

const pageLabel = (page: number): string => `Page ${page}`

/** 갈매기표. 이전은 왼쪽(RTL이면 CSS가 뒤집는다). */
const Chevron = ({ d }: { d: string }): ReactElement => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d={d} />
  </svg>
)

/**
 * 쪽 넘기기: 이름 있는 탐색 영역 안의 목록. 이전, 쪽 번호(사이는 줄임표), 다음.
 * 동작(지금 쪽, aria-current, 끝에서 aria-disabled, 쪽 범위, 링크와 단추)은 UI SDK의 Pagination.
 * `getHref`를 주면 진짜 링크라 스크립트 전에도 움직인다. 없으면 단추이고 `onPageChange`로 받는다.
 */
export function Pagination({ label = 'Pagination', previousLabel = 'Previous page', nextLabel = 'Next page', getPageLabel = pageLabel, glass = false, ref, ...props }: PaginationProps): ReactElement {
  const options = useMemo(() => (typeof glass === 'object' ? glass : {}), [glass])
  const local = useGlass<HTMLElement>(options)
  const merged = useMergedRef(ref, local)
  return (
    <>
      <Tokens />
      <Style name="pagination" css={CSS} />
      <Root aria-label={label} {...props} data-tobi="pagination" data-glass={glass ? '' : undefined} ref={glass ? merged : ref}>
        <PaginationList data-tobi="pagination-list">
          {({ items }) => (
            <>
              <PaginationItem>
                <PaginationPrevious aria-label={previousLabel} data-tobi="pagination-step">
                  <Chevron d="m15 5-7 7 7 7" />
                </PaginationPrevious>
              </PaginationItem>
              {items.map((item) => (
                <PaginationItem key={item}>
                  {typeof item === 'number' ? <PaginationLink page={item} aria-label={getPageLabel(item)} data-tobi="pagination-page" /> : <PaginationEllipsis data-tobi="pagination-ellipsis" />}
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext aria-label={nextLabel} data-tobi="pagination-step">
                  <Chevron d="m9 5 7 7-7 7" />
                </PaginationNext>
              </PaginationItem>
            </>
          )}
        </PaginationList>
      </Root>
    </>
  )
}
