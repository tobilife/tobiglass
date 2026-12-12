import { createContext, use, useId, type ComponentProps, type ComponentPropsWithoutRef, type ReactElement, type ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { PressOptions } from '../dom/press'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Toggle } from './sdk/control-tile'
import { Tokens } from './tokens'

const T = '[data-tobi=control-tile]'
const S = '[data-slot=control-'
// 제어 센터의 타일: 유리 알약 안에 동그란 아이콘, 옆에 이름과 지금 상태. 켜지면 아이콘 동그라미가 강조색으로 찬다.
// 작은 타일은 동그라미 하나만 보이고 이름은 화면 읽기에만 남는다
const CSS = `${T}{appearance:none;display:flex;align-items:center;gap:10px;min-width:0;min-height:44px;margin:0;padding:8px 14px 8px 8px;border:0;border-radius:22px;font:inherit;font-size:13px;text-align:start;color:var(--tobi-ink);cursor:pointer;-webkit-tap-highlight-color:transparent;--glass-tint:var(--tobi-tint);--glass-bevel:10;--glass-depth:16;--glass-blur:6;--glass-shadow:inset 0 0 0 1px var(--tobi-line);background-color:var(--glass-tint);box-shadow:var(--glass-shadow)}${T}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:3px}${T}[data-disabled]{opacity:.5;cursor:not-allowed}${S}icon]{display:grid;place-items:center;flex:none;width:36px;height:36px;border-radius:50%;background:var(--tobi-well);transition:background-color .2s,color .2s}${S}icon] svg{width:20px;height:20px}${T}[data-pressed] ${S}icon]{background:var(--tobi-accent);color:var(--tobi-on-accent)}${S}text]{display:grid;min-width:0}${S}label]{font-weight:600}${S}label],${S}detail]{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}${S}detail]{color:var(--tobi-soft)}${T}[data-size=compact]{place-self:start;aspect-ratio:1;padding:6px;border-radius:50%}${T}[data-size=compact] ${S}icon]{width:44px;height:44px}${T}[data-size=compact] ${S}text]{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}[data-tobi=control-group]{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,var(--control-min,150px)),1fr));gap:10px;padding:12px;border-radius:24px;--glass-tint:var(--tobi-panel);--glass-bevel:14;--glass-depth:22;--glass-blur:12;--glass-shadow:inset 0 0 0 1px var(--tobi-line),0 18px 44px -24px rgb(0 0 0/.5);background-color:var(--glass-tint);box-shadow:var(--glass-shadow)}@media (prefers-reduced-motion:reduce){${S}icon]{transition:none}}@media (prefers-reduced-transparency:reduce){${T},[data-tobi=control-group]{background-color:Canvas}}@media (forced-colors:active){${T}{border:1px solid ButtonText}${T}[data-pressed] ${S}icon]{forced-color-adjust:none;background:Highlight;color:HighlightText}}`

/** 유리 판 안의 타일은 유리를 겹치지 않는다: 판이 유리고, 타일은 옅은 색만 받는다 */
const InPanel = createContext(false)

export type ControlTileProps = Omit<ComponentProps<typeof Toggle>, 'children'> & {
  /** 무엇을 켜고 끄나 (예: "Wi-Fi"). 단추의 이름이다. */
  label: string
  /** 지금 상태나 연결된 것 (예: "Home"). 단추의 설명이 된다. */
  detail?: ReactNode
  /** 아이콘. 화면 읽기에서는 숨긴다. */
  icon: ReactNode
  /** `compact`면 동그라미 하나만 보인다 (이름은 화면 읽기에 남는다). */
  size?: 'regular' | 'compact'
  /** 유리 옵션. 기본: 혼자 서면 켜짐, ControlGroup 안에서는 꺼짐 (판이 이미 유리다). */
  glass?: boolean | Partial<GlassOptions>
  /** 젤 같은 누름 (유리와 함께). 기본 켜짐. */
  press?: boolean | Partial<PressOptions>
}

/**
 * 제어 센터의 켜고 끄는 타일 (Wi-Fi, 블루투스, 집중 모드). 진짜 `<button aria-pressed>`이고 동작은 UI SDK Toggle.
 * 이름은 `label`, `detail`은 설명으로 읽힌다.
 */
export function ControlTile({ label, detail, icon, size = 'regular', glass, press = true, ref, ...props }: ControlTileProps): ReactElement {
  const id = useId()
  glass ??= !use(InPanel)
  const local = useGlass<HTMLButtonElement>(typeof glass === 'object' ? glass : undefined, press)
  const merged = useMergedRef(ref, local)
  const described = detail != null && detail !== ''
  return (
    <>
      <Tokens />
      <Style name="control-tile" css={CSS} />
      <Toggle aria-labelledby={id + 'l'} aria-describedby={described ? id + 'd' : undefined} {...props} ref={glass ? merged : ref} data-tobi="control-tile" data-size={size === 'compact' ? size : undefined}>
        <span data-slot="control-icon" aria-hidden="true">
          {icon}
        </span>
        <span data-slot="control-text">
          <span data-slot="control-label" id={id + 'l'}>
            {label}
          </span>
          {described && (
            <span data-slot="control-detail" id={id + 'd'}>
              {detail}
            </span>
          )}
        </span>
      </Toggle>
    </>
  )
}

export type ControlGroupProps = ComponentPropsWithoutRef<'div'> & {
  /** 묶음의 이름 (예: "Connectivity"). */
  label: string
  /** 묶음 판의 유리. 기본 켜짐. */
  glass?: boolean | Partial<GlassOptions>
  ref?: ComponentProps<'div'>['ref']
}

/** 타일을 이름 붙은 유리 판에 격자로 모은다. 폭이 좁으면 한 줄에 하나씩. */
export function ControlGroup({ label, glass = true, ref, ...props }: ControlGroupProps): ReactElement {
  const local = useGlass<HTMLDivElement>(typeof glass === 'object' ? glass : undefined)
  const merged = useMergedRef(ref, local)
  return (
    <>
      <Tokens />
      <Style name="control-tile" css={CSS} />
      <InPanel value>
        <div role="group" aria-label={label} {...props} ref={glass ? merged : ref} data-tobi="control-group" />
      </InPanel>
    </>
  )
}
