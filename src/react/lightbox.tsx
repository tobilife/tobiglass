import { createContext, useContext, useState, type ComponentProps, type KeyboardEvent, type ReactElement, type ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import { RESET, Style } from './parts'
import { Dialog, DialogBackdrop, DialogClose, DialogContent, type DialogProps, DialogTitle, DialogTrigger } from './sdk/lightbox'
import { Tokens } from './tokens'
import { useGlass } from './use-glass'

const L = '[data-tobi=lightbox]'
const K = `[data-slot=dialog-backdrop]${L}`
const C = `[data-slot=dialog-content]${L}`
const B = '[data-tobi=lightbox-button]'
// 어두운 막 위에 그림 하나, 그 위에 뜨는 둥근 유리 단추 셋(이전, 다음, 닫기). 사진 위의 유리가 가장 잘 보이는 자리다
const CSS = `${K}{position:fixed;inset:0;z-index:50;background:var(--lightbox-scrim,rgb(8 8 12/.9));transition:opacity .22s ease-out}${K}:is([data-starting-style],[data-ending-style]){opacity:0}${C}{position:fixed;inset:0;z-index:50;box-sizing:border-box;width:auto;height:auto;max-width:none;max-height:none;margin:0;padding:64px 72px;border:0;overflow:hidden;background:none;color:#fff;display:grid;place-items:center;outline:none;transition:opacity .22s ease-out,scale .32s cubic-bezier(.2,1.3,.4,1)}${C}:is([data-starting-style],[data-ending-style]){opacity:0;scale:.96}[data-tobi=lightbox-stage]{display:grid;place-items:center;min-width:0;min-height:0;max-width:100%}[data-tobi=lightbox-figure]{display:grid;gap:12px;justify-items:center;margin:0;min-width:0}[data-tobi=lightbox-figure] img{display:block;max-width:100%;max-height:calc(100dvh - 168px);width:auto;height:auto;object-fit:contain;border-radius:var(--lightbox-radius,12px)}[data-tobi=lightbox-figure] figcaption{max-width:60ch;font-size:15px;line-height:1.45;text-align:center;color:rgb(255 255 255/.86)}[data-tobi=lightbox-counter]{position:absolute;inset-block-start:24px;inset-inline-start:24px;margin:0;font-size:15px;font-weight:650;font-variant-numeric:tabular-nums}[data-tobi=lightbox-title]{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}${B}{appearance:none;position:absolute;display:grid;place-items:center;width:48px;height:48px;margin:0;padding:0;border:0;border-radius:999px;font:inherit;color:#fff;cursor:pointer;--glass-tint:rgb(255 255 255/.14);--glass-bevel:12;--glass-depth:22;--glass-blur:2;--glass-shadow:inset 0 0 0 1px rgb(255 255 255/.3),0 6px 18px rgb(0 0 0/.3);--glass-solid:#1c1c1e;--glass-solid-text:#fff;background-color:var(--glass-tint)}${B}[data-step]{top:50%;translate:0 -50%}${B}[data-step=previous]{inset-inline-start:12px}${B}[data-step=next]{inset-inline-end:12px}${B}[data-slot=dialog-close]{inset-block-start:12px;inset-inline-end:12px}${B}[aria-disabled=true]{opacity:.35;cursor:default}${B}:focus-visible{outline:2px solid var(--lightbox-ring,#fff);outline-offset:3px}${B} svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}:dir(rtl)${B}[data-step] svg{scale:-1 1}[data-tobi=lightbox-trigger]${RESET}[data-tobi=lightbox-trigger]{cursor:zoom-in}@media (prefers-reduced-motion:reduce){${K},${C}{transition:opacity .15s}${C}:is([data-starting-style],[data-ending-style]){scale:1}}@media (prefers-reduced-transparency:reduce){${K}{background:#000}${B}{background-color:#1c1c1e}}@media (forced-colors:active){${B}{border:1px solid ButtonText;color:ButtonText}${C}{color:CanvasText}}`

const icon = (d: string): ReactElement => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
)

const counter = (index: number, count: number): string => `${index + 1} of ${count}`

/** 그림 하나. */
export interface LightboxImage {
  /** 그림 주소. */
  src: string
  /** 그림이 보여 주는 것. 읽는 프로그램이 읽으므로 꼭 쓴다. */
  alt: string
  /** 화면 밀도별 주소. */
  srcSet?: string
  /** 원래 크기. 주면 그림이 늦게 와도 자리가 흔들리지 않는다. */
  width?: number
  height?: number
  /** 그림 아래 설명. */
  caption?: ReactNode
}

export type LightboxProps = Omit<DialogProps, 'children'> & {
  /** 넘겨 볼 그림들. */
  images: readonly LightboxImage[]
  /** 보이는 그림의 순서(0부터). 주면 제어한다. */
  index?: number
  /** 처음 보이는 그림. 기본 0. */
  defaultIndex?: number
  /** 보이는 그림이 바뀔 때. */
  onIndexChange?: (index: number) => void
  /** 끝에서 처음으로 넘어간다. 기본 끔. */
  loop?: boolean
  /** 보기 창의 이름. 기본 "Images". */
  label?: string
  /** 단추 이름들. */
  closeLabel?: string
  previousLabel?: string
  nextLabel?: string
  /** 몇 번째인지 쓰는 글. 기본 "2 of 5". */
  formatCounter?: (index: number, count: number) => string
  /** 둥근 단추의 유리 옵션. */
  glass?: Partial<GlassOptions>
  /** 여는 단추들(LightboxTrigger). */
  children?: ReactNode
}

// 여는 단추가 어느 그림에서 열지 알린다
const Show = createContext<(index: number) => void>(() => {})

/**
 * 화면을 채우는 그림 보기. 동작(초점 가두기, Esc, 뒤 페이지 잠그기, 여는 단추로 초점 돌려주기)은 UI SDK의 Dialog,
 * 좌우 화살표(오른쪽에서 왼쪽으로 쓰는 글에서는 뒤집힌다)와 Home, End, 번호는 여기서 한다.
 */
export function Lightbox({ images, index, defaultIndex = 0, onIndexChange, loop = false, label = 'Images', closeLabel = 'Close', previousLabel = 'Previous image', nextLabel = 'Next image', formatCounter = counter, glass, children, ...props }: LightboxProps): ReactElement {
  const [own, setOwn] = useState(defaultIndex)
  const previous = useGlass<HTMLButtonElement>(glass)
  const next = useGlass<HTMLButtonElement>(glass)
  const close = useGlass<HTMLButtonElement>(glass)
  const count = images.length
  const current = Math.min(Math.max(index ?? own, 0), Math.max(count - 1, 0))
  const image = images[current]

  const show = (to: number): void => {
    setOwn(to)
    if (to !== current) onIndexChange?.(to)
  }
  // 범위 밖이면 그대로 둔다. loop면 끝과 처음이 이어진다
  const go = (to: number): void => {
    const target = loop && count ? (to + count) % count : to
    if (target >= 0 && target < count) show(target)
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    // 화살표는 읽는 방향을 따른다: 오른쪽에서 왼쪽으로 쓰면 왼쪽 화살표가 다음이다
    const forward = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1
    const { key } = event
    const to = key === 'ArrowRight' ? current + forward : key === 'ArrowLeft' ? current - forward : key === 'Home' ? 0 : key === 'End' ? count - 1 : null
    if (to === null) return
    event.preventDefault()
    go(to)
  }
  const first = !loop && current === 0
  const last = !loop && current === count - 1

  return (
    <Dialog {...props}>
      <Tokens />
      <Style name="lightbox" css={CSS} />
      <Show.Provider value={show}>{children}</Show.Provider>
      <DialogBackdrop data-tobi="lightbox" />
      <DialogContent data-tobi="lightbox" initialFocus="content" onKeyDown={onKeyDown}>
        <DialogTitle data-tobi="lightbox-title">{label}</DialogTitle>
        {/* 바뀌면 그림 설명과 번호를 읽어 준다 */}
        <div data-tobi="lightbox-stage" aria-live="polite">
          {image && (
            <figure data-tobi="lightbox-figure">
              <img key={current} src={image.src} srcSet={image.srcSet} alt={image.alt} width={image.width} height={image.height} decoding="async" />
              {image.caption != null && <figcaption>{image.caption}</figcaption>}
            </figure>
          )}
          <p data-tobi="lightbox-counter">{formatCounter(current, count)}</p>
        </div>
        {count > 1 && (
          <>
            {/* 끝에서는 막지 않고 aria-disabled로 둔다: 초점이 사라지지 않는다 */}
            <button type="button" data-tobi="lightbox-button" data-step="previous" aria-label={previousLabel} aria-disabled={first || undefined} onClick={() => go(current - 1)} ref={previous}>
              {icon('M15 5l-7 7 7 7')}
            </button>
            <button type="button" data-tobi="lightbox-button" data-step="next" aria-label={nextLabel} aria-disabled={last || undefined} onClick={() => go(current + 1)} ref={next}>
              {icon('M9 5l7 7-7 7')}
            </button>
          </>
        )}
        <DialogClose data-tobi="lightbox-button" aria-label={closeLabel} ref={close}>
          {icon('M6 6l12 12M18 6 6 18')}
        </DialogClose>
      </DialogContent>
    </Dialog>
  )
}

export type LightboxTriggerProps = ComponentProps<typeof DialogTrigger> & {
  /** 이 단추가 열 그림의 순서. 기본 0. */
  index?: number
}

/** 보기를 여는 단추(보통 작은 그림). 이름을 꼭 준다: 안의 그림 alt나 `aria-label`. */
export function LightboxTrigger({ index = 0, onClick, ...props }: LightboxTriggerProps): ReactElement {
  const show = useContext(Show)
  return (
    <DialogTrigger
      {...props}
      data-tobi="lightbox-trigger"
      onClick={(event) => {
        onClick?.(event)
        show(index)
      }}
    />
  )
}
