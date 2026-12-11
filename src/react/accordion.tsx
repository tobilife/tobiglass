import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Accordion as Root, AccordionHeader, AccordionItem as Item, AccordionPanel as Panel, AccordionTrigger as Trigger } from './sdk/accordion'
import { mapChildren, Tokens } from './tokens'

const A = '[data-tobi=accordion]'
// 템플릿의 FAQ: 질문마다 둥근 유리판, 오른쪽 동그라미 안의 +가 열리면 ×로 돈다. 답은 높이가 자라며 열린다
const CSS = `${A}{display:grid;gap:12px;min-width:0}${A} [data-slot=accordion-item]{border-radius:var(--accordion-radius,24px);color:var(--tobi-ink);--glass-tint:var(--tobi-tint);--glass-blur:10;--glass-bevel:14;--glass-depth:22;--glass-shadow:inset 0 0 0 1px var(--tobi-line),0 10px 30px -18px rgb(0 0 0/.4)}${A} [data-slot=accordion-header]{margin:0;font:inherit}${A} [data-slot=accordion-trigger]{appearance:none;box-sizing:border-box;width:100%;margin:0;border:0;background:none;font:inherit;color:inherit;display:flex;align-items:center;justify-content:space-between;gap:18px;padding:18px 20px 18px 24px;border-radius:inherit;font-size:17px;font-weight:600;letter-spacing:-.01em;text-align:start;cursor:pointer;-webkit-tap-highlight-color:transparent}${A} [data-slot=accordion-trigger]:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:3px}${A} [data-slot=accordion-trigger][data-disabled]{opacity:.5;cursor:not-allowed}${A} .ic{flex:none;width:34px;height:34px;padding:8px;box-sizing:border-box;border-radius:50%;color:var(--tobi-accent);background:var(--tobi-well);transition:rotate .4s cubic-bezier(.3,1.6,.4,1),background-color .2s,color .2s,scale .3s cubic-bezier(.3,1.6,.4,1)}${A} .ic svg{display:block;width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}${A} [data-slot=accordion-trigger]:hover .ic{background:var(--tobi-accent);color:var(--tobi-on-accent);scale:1.08}${A} [data-slot=accordion-trigger][aria-expanded=true] .ic{rotate:45deg}${A} [data-slot=accordion-panel]{height:var(--accordion-panel-height,auto);overflow:hidden;transition:height .42s cubic-bezier(.3,1.25,.4,1)}${A} [data-slot=accordion-panel]:is([data-starting-style],[data-ending-style]){height:0}${A} .body{padding:0 24px 20px;color:var(--tobi-soft);font-size:15px;line-height:1.6}@media (prefers-reduced-motion:reduce){${A} .ic,${A} [data-slot=accordion-panel]{transition:none;scale:none!important}}@media (forced-colors:active){${A} .ic{border:1px solid CanvasText}}`

const PLUS = (
  <span className="ic" aria-hidden="true">
    <svg viewBox="0 0 24 24">
      <path d="M12 5v14M5 12h14" />
    </svg>
  </span>
)

/** 질문과 답을 접었다 펴는 목록. 동작(펼침, 화살표·Home·End, 하나만 열기 / 여럿 열기)은 UI SDK의 Accordion. */
export function Accordion<A extends string = string>(props: Parameters<typeof Root<A>>[0]): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="accordion" css={CSS} />
      <Root<A> {...props} data-tobi="accordion" />
    </>
  )
}

export type AccordionItemProps = ComponentProps<typeof Item> & {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
}

/** 질문 하나와 그 답을 담는 유리판. `value`로 어느 것이 열렸는지 가린다. */
export function AccordionItem({ glass, ref, ...props }: AccordionItemProps): ReactElement {
  const local = useGlass<HTMLDivElement>(glass)
  const merged = useMergedRef(ref, local)
  return <Item {...props} ref={merged} />
}

/** 질문. 제목 요소(`AccordionHeader`, 기본 `<h3>`) 안의 버튼이고, 오른쪽에 열림 표시가 붙는다. */
export function AccordionTrigger({ children, ...props }: ComponentProps<typeof Trigger>): ReactElement {
  return (
    <AccordionHeader>
      <Trigger {...props}>
        {mapChildren(children, (node) => (
          <>
            {node}
            {PLUS}
          </>
        ))}
      </Trigger>
    </AccordionHeader>
  )
}

/** 답. 높이가 자라며 열리고 줄며 닫힌다. */
export function AccordionPanel({ children, ...props }: ComponentProps<typeof Panel>): ReactElement {
  return (
    <Panel {...props}>{mapChildren(children, (node) => <div className="body">{node}</div>)}</Panel>
  )
}
