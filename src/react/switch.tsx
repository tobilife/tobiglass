import { useLayoutEffect, useRef, type ComponentProps, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { SWITCH_CSS } from '../dom/skins/switch'
import { thumbSkin } from '../dom/skins/thumb'
import { keyOf, lightCss, RESET, Style, useMergedRef, withParts } from './parts'
import { Switch as Root, SwitchThumb, type SwitchState } from './sdk/switch'

const NAME = 'switch'
// 서버 렌더에서도 켜진 스위치는 손잡이가 오른쪽에 있다: 스크립트가 붙으면 인라인 --_p가 이어받는다
const CSS = `${lightCss(SWITCH_CSS, NAME)}[data-tobi=${NAME}]${RESET}[data-tobi=${NAME}][data-checked]{--_p:1}`
// 살짝만 넘쳤다 돌아온다: 스위치는 버튼보다 덜 출렁인다
const SPRING = { stiffness: 380, damping: 24, mass: 1 }

export type SwitchProps = ComponentProps<typeof Root> & {
  /** 손잡이 유리 옵션. `false`면 유리 없이 흰 알약. */
  glass?: Partial<GlassOptions> | false
  /** `false`면 스프링 없이 바로 옮긴다. `prefers-reduced-motion`은 늘 따른다. */
  motion?: boolean
}

/**
 * 켜고 끄는 스위치. 동작(역할, 키보드, 폼 값, 라벨)은 UI SDK의 Switch, 겉모습은 `<tobi-switch>`와 같은 스킨.
 * 손잡이는 쉬는 동안 흰 알약이고, 누르거나 움직이는 동안 맑은 유리로 부푼다.
 */
export function Switch({ glass, motion = true, children, ref, ...props }: SwitchProps): ReactElement {
  const root = useRef<HTMLButtonElement | null>(null)
  const thumb = useRef<HTMLSpanElement | null>(null)
  const merged = useMergedRef(ref, root)
  const glassKey = keyOf(glass)

  useLayoutEffect(() => {
    const host = root.current
    if (!host) return
    const skin = thumbSkin(host, thumb.current, { property: '--_p', spring: SPRING, swellGap: 0.06, glass: JSON.parse(glassKey) ?? undefined, motion })
    const read = (): number => (host.hasAttribute('data-checked') ? 1 : 0)
    skin.to(read(), true)
    // 상태는 UI SDK가 단 data-checked에서 읽는다: 제어·비제어·폼 reset을 따로 따라갈 필요가 없다
    const watch = new MutationObserver(() => skin.to(read()))
    watch.observe(host, { attributes: true, attributeFilter: ['data-checked'] })
    const release = (): void => skin.hold(false)
    const press = (e: PointerEvent): void => {
      if (e.button !== 0 || host.hasAttribute('data-disabled')) return
      skin.hold(true)
      addEventListener('pointerup', release, { once: true })
      addEventListener('pointercancel', release, { once: true })
    }
    host.addEventListener('pointerdown', press)
    return () => {
      watch.disconnect()
      host.removeEventListener('pointerdown', press)
      removeEventListener('pointerup', release)
      removeEventListener('pointercancel', release)
      skin.destroy()
      host.style.removeProperty('--_p')
      host.style.removeProperty('--_a')
    }
  }, [glassKey, motion])

  return (
    <>
      <Style name={NAME} css={CSS} />
      <Root {...props} data-tobi={NAME} ref={merged}>
        {withParts<SwitchState>(
          <>
            <span className="track" />
            <SwitchThumb className="thumb" ref={thumb} />
          </>,
          children,
        )}
      </Root>
    </>
  )
}
