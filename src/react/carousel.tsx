import type { ComponentProps, ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { PressOptions } from '../dom/press'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Carousel as Root, CarouselContent, CarouselItem, CarouselNext as Next, CarouselPrevious as Previous, CarouselViewport } from './sdk/carousel'
import { Tokens } from './tokens'

const R = '[data-tobi=carousel]'
const S = '[data-tobi=carousel-step]'
// 슬라이드 위에 뜨는 둥근 유리 단추 둘: 사진 위의 유리가 이 라이브러리가 가장 잘 보이는 자리다
const CSS = `${R}{position:relative;color:var(--tobi-ink)}${R} [data-slot=carousel-viewport]{border-radius:var(--carousel-radius,22px);scrollbar-width:none}${R} [data-slot=carousel-viewport]::-webkit-scrollbar{display:none}${R} [data-slot=carousel-content]{gap:var(--carousel-gap,12px)}${R} [data-slot=carousel-item]{flex-basis:var(--carousel-basis,100%);min-width:0;box-sizing:border-box}${S}{appearance:none;border:0;margin:0;font:inherit;position:absolute;top:50%;translate:0 -50%;z-index:1;display:grid;place-items:center;width:44px;height:44px;border-radius:999px;color:var(--carousel-step-ink,#fff);cursor:pointer;--glass-tint:rgb(255 255 255/.12);--glass-bevel:12;--glass-depth:22;--glass-blur:2;--glass-shadow:inset 0 0 0 1px rgb(255 255 255/.35),0 6px 18px rgb(0 0 0/.25);transition:opacity var(--tobi-dur-1,.15s)}${S}[data-slot=carousel-previous]{inset-inline-start:12px}${S}[data-slot=carousel-next]{inset-inline-end:12px}${S}[data-disabled]{opacity:0;pointer-events:none}${S}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:3px;opacity:1}${S} svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 1px 2px rgb(0 0 0/.4))}:dir(rtl)${S} svg{scale:-1 1}@media (prefers-reduced-motion:reduce){${S}{transition:none}}@media (forced-colors:active){${S}{border:1px solid ButtonText;color:ButtonText}}`

const icon = (d: string): ReactElement => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
)

export type CarouselProps = ComponentProps<typeof Root>

/**
 * 옆으로 넘기는 슬라이드. 동작(브라우저 스크롤과 스냅, 이전·다음, 보이는 슬라이드 알리기, RTL)은 UI SDK의 Carousel,
 * 겉모습은 슬라이드 위에 뜨는 둥근 유리 단추. 슬라이드 폭은 `--carousel-basis`(기본 100%), 사이는 `--carousel-gap`.
 */
export function Carousel(props: CarouselProps): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="carousel" css={CSS} />
      <Root {...props} data-tobi="carousel" />
    </>
  )
}

interface Glassy {
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
  /** 젤 같은 누름. 기본 켜짐, `false`면 끈다. */
  press?: boolean | Partial<PressOptions>
}

export type CarouselPreviousProps = ComponentProps<typeof Previous> & Glassy
export type CarouselNextProps = ComponentProps<typeof Next> & Glassy

/** 이전 슬라이드로 가는 유리 단추. 안이 비면 꺾쇠를 넣고 이름은 "Previous slide". */
export function CarouselPrevious({ glass, press = true, ref, children, ...props }: CarouselPreviousProps): ReactElement {
  const merged = useMergedRef(ref, useGlass<HTMLButtonElement>(glass, press))
  return (
    <Previous aria-label={children ? undefined : 'Previous slide'} {...props} data-tobi="carousel-step" ref={merged}>
      {children ?? icon('M15 5l-7 7 7 7')}
    </Previous>
  )
}

/** 다음 슬라이드로 가는 유리 단추. 안이 비면 꺾쇠를 넣고 이름은 "Next slide". */
export function CarouselNext({ glass, press = true, ref, children, ...props }: CarouselNextProps): ReactElement {
  const merged = useMergedRef(ref, useGlass<HTMLButtonElement>(glass, press))
  return (
    <Next aria-label={children ? undefined : 'Next slide'} {...props} data-tobi="carousel-step" ref={merged}>
      {children ?? icon('M9 5l7 7-7 7')}
    </Next>
  )
}

export { CarouselContent, CarouselItem, CarouselViewport }
