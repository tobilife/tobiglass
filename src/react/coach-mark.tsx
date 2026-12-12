import { useRef, useState, type ComponentProps, type ReactElement, type ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import { POPUP_AWAY, POPUP_BOX } from '../dom/skins/popup'
import { useGlass } from './use-glass'
import { Style } from './parts'
import { createPopoverController, Popover, PopoverArrow, PopoverClose, PopoverContent, PopoverDescription, type PopoverProps, PopoverTitle } from './sdk/coach-mark'
import { Tokens } from './tokens'

const P = '[data-slot=popover-content][data-tobi=coach-mark]'
const A = '[data-tobi=coach-mark-arrow]'
const N = '[data-tobi=coach-mark-next]'
const X = '[data-tobi=coach-mark-close]'
// 팝업 스킨의 유리판에 화살표 하나. 화살표는 45도 돌린 네모의 바깥 절반만 보인다: 판과 겹치는 절반이 틴트를 두 번 칠하지 않게
const CSS = `${P}{${POPUP_BOX};overflow:visible;padding:16px 18px;width:var(--coach-mark-width,min(300px,calc(100vw - 24px)));display:grid;gap:10px;line-height:1.45}${P}:is([data-starting-style],[data-ending-style]){${POPUP_AWAY}}${P} [data-slot=popover-title]{margin:0;padding-inline-end:28px;font-size:16px;font-weight:700;letter-spacing:-.01em}${P} [data-slot=popover-description]{margin:4px 0 0;color:var(--tobi-soft);font-size:14px}${A}{width:14px;height:14px;rotate:45deg;background:var(--glass-tint);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}${A}[data-side=bottom]{top:-7px;clip-path:polygon(0 0,100% 0,0 100%)}${A}[data-side=top]{bottom:-7px;clip-path:polygon(100% 0,100% 100%,0 100%)}${A}[data-side=right]{left:-7px;clip-path:polygon(0 0,0 100%,100% 100%)}${A}[data-side=left]{right:-7px;clip-path:polygon(0 0,100% 0,100% 100%)}[data-tobi=coach-mark-footer]{display:flex;align-items:center;gap:12px}[data-tobi=coach-mark-count]{color:var(--tobi-soft);font-size:13px;font-weight:600;font-variant-numeric:tabular-nums}${N}{appearance:none;position:relative;margin:0;margin-inline-start:auto;min-width:72px;height:36px;padding:0 16px;border:0;border-radius:999px;background:var(--tobi-accent);color:var(--tobi-on-accent);font:inherit;font-size:14px;font-weight:650;cursor:pointer;-webkit-tap-highlight-color:transparent}${N}::before{content:"";position:absolute;inset:-4px}${X}{appearance:none;position:absolute;inset-block-start:10px;inset-inline-end:10px;display:grid;place-items:center;width:28px;height:28px;margin:0;padding:0;border:0;border-radius:999px;background:none;font:inherit;color:var(--tobi-soft);cursor:pointer;transition:background-color var(--tobi-dur-1,.15s)}${X}::before{content:"";position:absolute;inset:-8px}${X}:hover{background:color-mix(in srgb,var(--tobi-ink) 9%,transparent);color:var(--tobi-ink)}${X} svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}:is(${N},${X}):focus-visible{outline:2px solid var(--tobi-accent);outline-offset:3px}@media (prefers-reduced-motion:reduce){${P}{transition:opacity .15s}${P}:is([data-starting-style],[data-ending-style]){scale:1}${X}{transition:none}}@media (prefers-reduced-transparency:reduce){${A}{background:var(--glass-solid,Canvas);-webkit-backdrop-filter:none;backdrop-filter:none}}@media (forced-colors:active){${P}{border:1px solid CanvasText}${A}{background:CanvasText}${N}{border:1px solid ButtonText;color:ButtonText}${X}{color:ButtonText}}`

const count = (step: number, total: number): string => `${step + 1} of ${total}`

/** 투어의 한 걸음. */
export interface CoachMarkStep {
  /** 가리킬 요소: 요소나 CSS 선택자. */
  anchor: HTMLElement | string | null
  /** 제목. 이것이 판의 이름이 된다. */
  title: ReactNode
  /** 한두 문장. */
  text?: ReactNode
}

type Placement = Pick<ComponentProps<typeof PopoverContent>, 'side' | 'align' | 'sideOffset'>

export type CoachMarkProps = Omit<PopoverProps, 'children'> &
  Placement & {
    /** 걸음들. 하나면 번호 없이 Done만 보인다. */
    steps: readonly CoachMarkStep[]
    /** 지금 걸음(0부터). 주면 제어한다. */
    step?: number
    /** 처음 걸음. 기본 0. */
    defaultStep?: number
    /** Next로 걸음이 바뀔 때. */
    onStepChange?: (step: number) => void
    /** 마지막 걸음에서 Done을 눌렀을 때. 판은 닫힌다. */
    onDone?: () => void
    /** 단추 이름들. */
    nextLabel?: string
    doneLabel?: string
    closeLabel?: string
    /** 걸음 번호 글. 기본 "1 of 3". */
    formatCount?: (step: number, total: number) => string
    /** 판의 유리 옵션. */
    glass?: Partial<GlassOptions>
  }

/**
 * 페이지의 한 곳을 화살표로 가리키는 유리 설명판. 짧은 둘러보기에 쓴다: 제목, 글, "1 of 3", Next와 마지막의 Done.
 * 동작(앵커에 붙여 자리 잡기, 초점, Esc와 바깥 누르기로 닫기)은 UI SDK의 Popover. 닫히면 초점은 지금 가리키는 요소로 간다.
 */
export function CoachMark({ steps, step, defaultStep = 0, onStepChange, onDone, nextLabel = 'Next', doneLabel = 'Done', closeLabel = 'Close', formatCount = count, side, align, sideOffset = 14, glass, controller, ...props }: CoachMarkProps): ReactElement {
  const [own] = useState(() => createPopoverController())
  const control = controller ?? own
  const [inner, setInner] = useState(defaultStep)
  const total = steps.length
  const current = Math.min(Math.max(step ?? inner, 0), Math.max(total - 1, 0))
  const mark = steps[current]
  const last = current >= total - 1
  const next = useRef<HTMLButtonElement | null>(null)
  const local = useGlass<HTMLDivElement>(glass)
  // 선택자는 쓸 때 찾는다: 서버에는 document가 없다
  const anchor = (): HTMLElement | null => {
    const target = mark?.anchor ?? null
    return typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target
  }
  const advance = (): void => {
    if (last) {
      control.close()
      onDone?.()
      return
    }
    setInner(current + 1)
    onStepChange?.(current + 1)
  }
  return (
    <Popover {...props} controller={control}>
      <Tokens />
      <Style name="coach-mark" css={CSS} />
      {/* 초점은 Next에서 시작한다: Enter만 눌러 가며 따라갈 수 있다. Next와 Done은 같은 단추라서 초점이 머문다 */}
      <PopoverContent data-tobi="coach-mark" ref={local} anchor={mark?.anchor ?? null} side={side} align={align} sideOffset={sideOffset} initialFocus={() => next.current} finalFocus={anchor}>
        <PopoverArrow data-tobi="coach-mark-arrow" />
        <div data-tobi="coach-mark-body" aria-live="polite">
          <PopoverTitle>{mark?.title}</PopoverTitle>
          {mark?.text != null && <PopoverDescription>{mark.text}</PopoverDescription>}
        </div>
        <div data-tobi="coach-mark-footer">
          {total > 1 && <span data-tobi="coach-mark-count">{formatCount(current, total)}</span>}
          <button type="button" data-tobi="coach-mark-next" onClick={advance} ref={next}>
            {last ? doneLabel : nextLabel}
          </button>
        </div>
        <PopoverClose data-tobi="coach-mark-close" aria-label={closeLabel}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M7 7l10 10M17 7 7 17" />
          </svg>
        </PopoverClose>
      </PopoverContent>
    </Popover>
  )
}
