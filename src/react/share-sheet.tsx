import { createContext, useContext, useState, type ComponentProps, type ReactElement, type ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import { DIALOG_AWAY, DIALOG_BOX, DIALOG_MOVE, DIALOG_SCRIM } from '../dom/skins/dialog'
import { useGlass } from './use-glass'
import { Style } from './parts'
import { createDialogController, Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, type DialogProps, DialogTitle, DialogTrigger } from './sdk/share-sheet'
import { Tokens } from './tokens'

const S = '[data-tobi=share-sheet]'
const K = `[data-slot=dialog-backdrop]${S}`
const C = `[data-slot=dialog-content]${S}`
const T = '[data-tobi=share-sheet-target]'
const I = '[data-tobi=share-sheet-icon]'
const X = '[data-tobi=share-sheet-close]'
// 다이얼로그와 같은 유리 패널에 둥근 아이콘 타일 격자. 타일마다 유리를 씌우지 않는다: 유리 하나가 필터 하나다
const CSS = `${K}{position:fixed;inset:0;z-index:50;background:${DIALOG_SCRIM};transition:opacity .22s ease-out}${K}:is([data-starting-style],[data-ending-style]){opacity:0}${C}{${DIALOG_BOX};position:fixed;inset:0;z-index:50;height:fit-content;margin:auto;display:grid;gap:16px;outline:none;color:var(--tobi-ink);--glass-tint:var(--dialog-tint,var(--tobi-panel));transition:${DIALOG_MOVE}}${C}:is([data-starting-style],[data-ending-style]){${DIALOG_AWAY}}${S} [data-slot=dialog-title]{margin:0;padding-inline-end:40px;font-size:20px;font-weight:700;letter-spacing:-.01em;line-height:1.25}${S} [data-slot=dialog-description]{margin:-10px 0 0;color:var(--tobi-soft);font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}[data-tobi=share-sheet-targets]{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:6px;margin:0;padding:0;list-style:none}${T}{appearance:none;box-sizing:border-box;display:grid;justify-items:center;align-content:start;gap:6px;width:100%;min-height:44px;margin:0;padding:8px 2px;border:0;border-radius:16px;background:none;font:inherit;font-size:13px;font-weight:550;line-height:1.25;color:inherit;text-align:center;text-decoration:none;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color var(--tobi-dur-1,.15s)}${T}:hover{background:color-mix(in srgb,var(--tobi-ink) 7%,transparent)}${T}:focus-visible,${X}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px}${I}{display:grid;place-items:center;width:52px;height:52px;border-radius:999px;background:color-mix(in srgb,var(--tobi-ink) 9%,transparent)}${I} svg{width:24px;height:24px}${X}{appearance:none;position:absolute;inset-block-start:22px;inset-inline-end:22px;display:grid;place-items:center;width:32px;height:32px;margin:0;padding:0;border:0;border-radius:999px;background:color-mix(in srgb,var(--tobi-ink) 9%,transparent);font:inherit;color:var(--tobi-soft);cursor:pointer}${X}::before{content:"";position:absolute;inset:-6px}:is(${I},${X}) svg{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}${X} svg{width:16px;height:16px;stroke-width:2.4}[data-tobi=share-sheet-status]{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}@media (prefers-reduced-motion:reduce){${K},${C}{transition:opacity .15s}${C}:is([data-starting-style],[data-ending-style]){scale:1;translate:0 0}${T}{transition:none}}@media (prefers-reduced-transparency:reduce){${K}{background:rgb(0 0 0/.75)}:is(${I},${X}){background:color-mix(in srgb,var(--tobi-ink) 9%,Canvas)}}@media (forced-colors:active){${C},${I}{border:1px solid CanvasText}${X}{border:1px solid ButtonText;color:ButtonText}}`

const LINK = 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'
const CHECK = 'M5 12.5l4.5 4.5L19 7.5'

const glyph = (d: string): ReactElement => (
  <svg viewBox="0 0 24 24">
    <path d={d} />
  </svg>
)

/** 나눌 것. `navigator.share`에 그대로 넘긴다. */
export interface ShareSheetData {
  url: string
  title?: string
  text?: string
}

/** 나눌 곳 하나. `href`면 새 창 링크, `onSelect`면 단추가 된다. 고르면 시트가 닫힌다. */
export interface ShareTarget {
  /** 보이는 이름. */
  label: string
  /** 아이콘. 읽는 프로그램에는 숨긴다. */
  icon?: ReactNode
  /** 링크 주소, 또는 나눌 것으로 주소를 만드는 함수. */
  href?: string | ((data: ShareSheetData) => string)
  /** 골랐을 때. */
  onSelect?: (data: ShareSheetData) => void
}

export type ShareSheetProps = Omit<DialogProps, 'children'> &
  ShareSheetData & {
    /** 앱이 주는 나눌 곳들. 맨 뒤에 "Copy link"가 붙는다. */
    targets?: readonly ShareTarget[]
    /** 브라우저에 공유 시트(`navigator.share`)가 있으면 그것을 연다. 기본 켜짐. */
    native?: boolean
    /** 시트 제목. 기본 "Share". */
    label?: string
    /** 복사 단추 이름과 복사한 뒤의 이름. */
    copyLabel?: string
    copiedLabel?: string
    /** 닫기 단추 이름. 기본 "Close". */
    closeLabel?: string
    /** 링크를 복사한 뒤. */
    onCopy?: (url: string) => void
    /** 패널의 유리 옵션. */
    glass?: Partial<GlassOptions>
    /** 여는 단추(ShareSheetTrigger). */
    children?: ReactNode
  }

interface Shared {
  data: ShareSheetData
  native: boolean
  open: () => void
}

const Share = createContext<Shared | null>(null)

/** 타일 격자와 복사 상태. 시트가 닫히면 사라지므로 다시 열면 "Copy link"로 돌아온다. */
function Targets({ data, targets, copyLabel, copiedLabel, onCopy, close }: { data: ShareSheetData; targets: readonly ShareTarget[]; copyLabel: string; copiedLabel: string; onCopy: ((url: string) => void) | undefined; close: () => void }): ReactElement {
  const [copied, setCopied] = useState(false)
  const copy = (): void => {
    // 클립보드가 없거나 막히면 아무것도 바꾸지 않는다
    void navigator.clipboard?.writeText(data.url).then(
      () => {
        setCopied(true)
        onCopy?.(data.url)
      },
      () => {},
    )
  }
  const tile = (icon: ReactNode, label: string): ReactNode => (
    <>
      <span data-tobi="share-sheet-icon" aria-hidden="true">
        {icon}
      </span>
      {label}
    </>
  )
  return (
    <>
      {/* list-style:none이면 Safari가 목록임을 잊는다: role을 다시 단다 */}
      <ul data-tobi="share-sheet-targets" role="list">
        {targets.map((target, i) => {
          const href = typeof target.href === 'function' ? target.href(data) : target.href
          const pick = (): void => {
            target.onSelect?.(data)
            close()
          }
          return (
            <li key={`${i}-${target.label}`}>
              {href ? (
                <a data-tobi="share-sheet-target" href={href} target="_blank" rel="noopener noreferrer" onClick={pick}>
                  {tile(target.icon, target.label)}
                </a>
              ) : (
                <button type="button" data-tobi="share-sheet-target" onClick={pick}>
                  {tile(target.icon, target.label)}
                </button>
              )}
            </li>
          )
        })}
        <li>
          <button type="button" data-tobi="share-sheet-target" data-action="copy" onClick={copy}>
            {tile(glyph(copied ? CHECK : LINK), copied ? copiedLabel : copyLabel)}
          </button>
        </li>
      </ul>
      <p data-tobi="share-sheet-status" role="status">
        {copied ? copiedLabel : ''}
      </p>
    </>
  )
}

/**
 * 공유. 누르면 브라우저의 공유 시트를 열고, 없거나 실패하면 유리 시트(앱이 준 곳들과 링크 복사)를 연다.
 * `navigator`는 누를 때만 본다: 서버 렌더에서 안전하다. 동작(초점, Esc, 바깥 누르기, 뒤 페이지 잠그기)은 UI SDK의 Dialog.
 */
export function ShareSheet({ url, title, text, targets = [], native = true, label = 'Share', copyLabel = 'Copy link', copiedLabel = 'Link copied', closeLabel = 'Close', onCopy, glass, controller, children, ...props }: ShareSheetProps): ReactElement {
  const [own] = useState(() => createDialogController())
  const control = controller ?? own
  const local = useGlass<HTMLDivElement>(glass)
  const data: ShareSheetData = { url, title, text }
  const open = (): void => {
    void control.open()
  }
  const close = (): void => {
    control.close()
  }
  return (
    <Dialog {...props} controller={control}>
      <Tokens />
      <Style name="share-sheet" css={CSS} />
      <Share.Provider value={{ data, native, open }}>{children}</Share.Provider>
      <DialogBackdrop data-tobi="share-sheet" />
      <DialogContent data-tobi="share-sheet" ref={local}>
        <DialogTitle>{label}</DialogTitle>
        <DialogDescription>{title ?? url}</DialogDescription>
        <Targets data={data} targets={targets} copyLabel={copyLabel} copiedLabel={copiedLabel} onCopy={onCopy} close={close} />
        <DialogClose data-tobi="share-sheet-close" aria-label={closeLabel}>
          {glyph('M7 7l10 10M17 7 7 17')}
        </DialogClose>
      </DialogContent>
    </Dialog>
  )
}

export type ShareSheetTriggerProps = ComponentProps<typeof DialogTrigger>

/** 공유 단추. 브라우저 공유 시트가 열리면 유리 시트는 열지 않는다; 사용자가 취소해도 그대로 둔다. */
export function ShareSheetTrigger({ onClick, ...props }: ShareSheetTriggerProps): ReactElement {
  const share = useContext(Share)
  return (
    <DialogTrigger
      {...props}
      data-tobi="share-sheet-trigger"
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented || !share?.native || typeof navigator.share !== 'function') return
        const { data, open } = share
        if (typeof navigator.canShare === 'function' && !navigator.canShare(data)) return
        // 기본 동작을 막으면 UI SDK가 시트를 열지 않는다
        event.preventDefault()
        navigator.share(data).catch((error: unknown) => {
          // 취소(AbortError)는 사용자의 뜻이다. 다른 실패면 시트로 대신한다
          if ((error as { name?: string } | null)?.name !== 'AbortError') open()
        })
      }}
    />
  )
}
