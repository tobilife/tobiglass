import { useId, useLayoutEffect, useRef, type ComponentProps, type ReactElement, type ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import { SWITCH_CSS } from '../dom/skins/switch'
import { thumbSkin } from '../dom/skins/thumb'
import { keyOf, lightCss, RESET, Style, useMergedRef } from './parts'
import { Switch as Root, SwitchThumb } from './sdk/switch-field'
import { Tokens } from './tokens'

const NAME = 'switch-field-control'
const F = '[data-tobi=switch-field]'
const S = `[data-tobi=${NAME}]`
// 설정 한 줄: 글 시작 쪽에 라벨과 설명, 글 끝 쪽에 스위치. 줄 전체가 <label>이라 어디를 눌러도 스위치가 켜지고 꺼진다.
// 스위치는 Switch와 같은 스킨. 오른쪽에서 왼쪽으로 읽는 글에서는 손잡이가 켜지면 왼쪽으로 간다. 투명도 줄이기에서는 꺼진 바탕이 불투명한 회색
const CSS = `${F}{box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:44px;padding:8px 0;color:var(--tobi-ink);font-size:15px;cursor:pointer;-webkit-tap-highlight-color:transparent;--switch-ring:var(--tobi-accent)}${F}[data-disabled]{cursor:not-allowed}${F}[data-disabled] [data-tobi=switch-field-text]{opacity:.5}[data-tobi=switch-field-text]{display:grid;gap:2px;min-width:0}[data-tobi=switch-field-label]{line-height:1.3}[data-tobi=switch-field-description]{font-size:13px;line-height:1.4;color:var(--tobi-soft)}${lightCss(SWITCH_CSS, NAME)}${S}${RESET}${S}{flex:none}${S}[data-checked]{--_p:1}${S}:dir(rtl) .thumb{left:auto;right:calc(2px + var(--_p)*(100% - var(--_thumb) - 4px))}@media (prefers-reduced-transparency:reduce){${S}{--switch-off:#8e8e93}}`
// Switch와 같은 스프링: 살짝만 넘쳤다 돌아온다
const SPRING = { stiffness: 380, damping: 24, mass: 1 }

export type SwitchFieldProps = Omit<ComponentProps<typeof Root>, 'children'> & {
  /** 줄의 라벨. 스위치의 이름이 된다. */
  label: ReactNode
  /** 라벨 아래의 설명. 스위치의 `aria-describedby`가 된다. */
  description?: ReactNode
  /** 손잡이 유리 옵션. `false`면 유리 없이 흰 알약. */
  glass?: Partial<GlassOptions> | false
  /** `false`면 스프링 없이 바로 옮긴다. `prefers-reduced-motion`은 늘 따른다. */
  motion?: boolean
}

/**
 * 설정 한 줄의 스위치. 동작(`role="switch"`, Space, 폼 값, 필수)은 UI SDK의 Switch, 겉모습은 Switch와 같은 스킨.
 * 줄 전체(라벨과 설명까지)가 누름 영역이다. 나머지 속성은 스위치에 간다.
 */
export function SwitchField({ label, description, glass, motion = true, ref, ...props }: SwitchFieldProps): ReactElement {
  const id = useId()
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
      <Tokens />
      <Style name="switch-field" css={CSS} />
      <label data-tobi="switch-field" data-disabled={props.disabled ? '' : undefined}>
        <span data-tobi="switch-field-text">
          <span id={`${id}l`} data-tobi="switch-field-label">
            {label}
          </span>
          {description != null && (
            <span id={`${id}d`} data-tobi="switch-field-description">
              {description}
            </span>
          )}
        </span>
        <Root aria-labelledby={props['aria-label'] ? undefined : `${id}l`} aria-describedby={description == null ? undefined : `${id}d`} {...props} data-tobi={NAME} ref={merged}>
          <span className="track" />
          <SwitchThumb className="thumb" ref={thumb} />
        </Root>
      </label>
    </>
  )
}
