import { useLayoutEffect, useRef, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { SLIDER_CSS } from '../dom/skins/slider'
import { thumbSkin } from '../dom/skins/thumb'
import { keyOf, lightCss, Style, useMergedRef } from './parts'
import { Slider as Root, SliderControl, SliderIndicator, SliderThumb, SliderTrack } from './sdk/slider'

const NAME = 'slider'
const R = `[data-tobi=${NAME}]`
// UI SDK는 손잡이와 채움을 인라인 스타일로 놓는다. 서버 렌더에서는 그 자리를 쓰고(손잡이 가장자리 정렬),
// 스크립트가 붙으면(data-live) 스프링이 칠하는 --_f로 덮어쓴다.
const CSS = `${lightCss(SLIDER_CSS, NAME)}${R} .control{position:absolute;inset:0}${R} .rail{position:absolute!important}${R} .thumb{top:50%!important;bottom:auto!important;height:calc(100% - 4px)}${R} .thumb:has(:focus-visible){outline:2px solid var(--slider-ring,Highlight);outline-offset:2px}${R}[data-live] .thumb{inset-inline-start:calc(var(--_f)*(100% - var(--_thumb)))!important;translate:0 -50%!important}${R}[data-live] .fill{width:calc(var(--_f)*(100% - var(--_thumb)) + var(--_thumb)/2)!important}`

type RootProps = Parameters<typeof Root<number>>[0]

export type SliderProps = Omit<RootProps, 'thumbAlignment' | 'orientation' | 'children'> & {
  /** 손잡이 유리 옵션. `false`면 유리 없이 흰 알약. */
  glass?: Partial<GlassOptions> | false
  /** `false`면 스프링 없이 바로 옮긴다. `prefers-reduced-motion`은 늘 따른다. */
  motion?: boolean
}

/** `--slider-thumb-position`(값의 백분율)을 0~1로. */
const fractionOf = (thumb: HTMLElement | null): number | null => {
  const raw = thumb?.style.getPropertyValue('--slider-thumb-position')
  const n = raw ? parseFloat(raw) : NaN
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n / 100)) : null
}

/**
 * 손잡이 하나짜리 가로 슬라이더. 동작(역할, 화살표·Page·Home/End, 폼 값, RTL)은 UI SDK의 Slider,
 * 겉모습은 `<tobi-slider>`와 같은 스킨. 손잡이를 잡으면 맑은 유리 렌즈로 부푼다.
 * `aria-label`·`aria-labelledby`는 실제 입력(손잡이)에 붙는다.
 */
export function Slider({ glass, motion = true, ref, 'aria-label': label, 'aria-labelledby': labelledBy, ...props }: SliderProps): ReactElement {
  const root = useRef<HTMLDivElement | null>(null)
  const thumb = useRef<HTMLDivElement | null>(null)
  const merged = useMergedRef(ref, root)
  const glassKey = keyOf(glass)

  useLayoutEffect(() => {
    const host = root.current
    if (!host) return
    const skin = thumbSkin(host, thumb.current, { property: '--_f', clamp: true, glass: JSON.parse(glassKey) ?? undefined, motion })
    let held = false
    const read = (instant: boolean): void => {
      const f = fractionOf(thumb.current)
      if (f !== null && (instant || f !== skin.target)) skin.to(f, instant)
      const dragging = host.hasAttribute('data-dragging')
      if (dragging !== held) skin.hold((held = dragging))
    }
    read(true)
    host.setAttribute('data-live', '')
    // 값은 UI SDK가 손잡이에 쓰는 --slider-thumb-position에서, 잡음은 data-dragging에서 읽는다.
    // 뿌리의 style은 지켜보지 않는다: 스프링이 매 프레임 거기에 칠한다
    const watch = new MutationObserver(() => read(false))
    watch.observe(host, { attributes: true, attributeFilter: ['data-dragging'] })
    if (thumb.current) watch.observe(thumb.current, { attributes: true, attributeFilter: ['style'] })
    return () => {
      watch.disconnect()
      skin.destroy()
      host.removeAttribute('data-live')
      host.style.removeProperty('--_f')
      host.style.removeProperty('--_a')
    }
  }, [glassKey, motion])

  return (
    <>
      <Style name={NAME} css={CSS} />
      <Root {...props} thumbAlignment="edge" data-tobi={NAME} ref={merged}>
        <SliderControl className="control">
          <SliderTrack className="rail">
            <SliderIndicator className="fill" />
          </SliderTrack>
          <SliderThumb className="thumb" ref={thumb} aria-label={label} aria-labelledby={labelledBy} />
        </SliderControl>
      </Root>
    </>
  )
}
