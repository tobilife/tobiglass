import { useLayoutEffect, useRef, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { lensSkin, SEGMENTED_CSS } from '../dom/skins/segmented'
import { keyOf, lightCss, Style, useMergedRef, withParts } from './parts'
import { SegmentedControl as Root, SegmentedControlIndicator, SegmentedControlItem, type SegmentedControlState } from './sdk/segmented-control'

const NAME = 'segmented-control'
// 스크립트가 렌즈 자리를 재기 전(서버 렌더)에는 렌즈를 숨긴다
const CSS = `${lightCss(SEGMENTED_CSS, NAME, '[data-slot=segmented-control-item]')}[data-tobi=${NAME}] .lens:not([data-visible]){display:none}`

type RootProps<T extends string> = Parameters<typeof Root<T>>[0]

export type SegmentedControlProps<T extends string = string> = RootProps<T> & {
  /** 렌즈 유리 옵션. `false`면 유리 없이 옅은 알약. */
  glass?: Partial<GlassOptions> | false
  /** `false`면 렌즈가 스프링 없이 바로 옮겨 간다. `prefers-reduced-motion`은 늘 따른다. */
  motion?: boolean
}

const px = (lens: HTMLElement, name: string): number => parseFloat(lens.style.getPropertyValue(`--segmented-control-indicator-${name}`))

/**
 * 하나를 고르는 세그먼트 컨트롤. 동작(라디오 그룹, 화살표, 폼 값, RTL)은 UI SDK의 SegmentedControl(실험 단계),
 * 겉모습은 `<tobi-segmented>`와 같은 스킨: 선택은 유리 렌즈가 라벨 위를 건너가며 옮겨진다.
 * 선택지는 `SegmentedControlItem`.
 *
 * @experimental UI SDK가 SegmentedControl을 실험 단계로 둔다: 다음 UI SDK 판에서 props가 바뀔 수 있다.
 */
export function SegmentedControl<T extends string = string>({ glass, motion = true, children, ref, ...props }: SegmentedControlProps<T>): ReactElement {
  const root = useRef<HTMLDivElement | null>(null)
  const lens = useRef<HTMLSpanElement | null>(null)
  const merged = useMergedRef(ref, root)
  const glassKey = keyOf(glass)

  useLayoutEffect(() => {
    const host = root.current
    const el = lens.current
    if (!host || !el) return
    const skin = lensSkin(host, el, { glass: JSON.parse(glassKey) ?? undefined, motion })
    // 자리는 UI SDK가 표시 조각에 쓰는 --segmented-control-indicator-left·width에서 읽는다
    const read = (instant: boolean): void => {
      const left = px(el, 'left')
      const width = px(el, 'width')
      if (!el.hasAttribute('data-visible') || !(width > 0)) skin.hide()
      else skin.place(left, width, instant)
    }
    read(true)
    const watch = new MutationObserver(() => read(false))
    watch.observe(el, { attributes: true, attributeFilter: ['style', 'data-visible'] })
    return () => {
      watch.disconnect()
      skin.destroy()
      el.hidden = false
    }
  }, [glassKey, motion])

  return (
    <>
      <Style name={NAME} css={CSS} />
      <Root<T> {...props} data-tobi={NAME} ref={merged}>
        {withParts<SegmentedControlState>(<SegmentedControlIndicator className="lens" ref={lens} />, children)}
      </Root>
    </>
  )
}

export { SegmentedControlItem }
