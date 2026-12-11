import type { ReactElement, ReactNode } from 'react'

import type { GlassOptions } from '../dom/glass'
import type { PressOptions } from '../dom/press'
import { useGlass } from './use-glass'
import { Style, useMergedRef } from './parts'
import { Tokens } from './tokens'
import { Button as Root, type ButtonProps as RootProps } from './sdk/icon-button'

const B = '[data-tobi=icon-button]'
// 보이는 크기(--_s)와 누름 영역은 따로다: 작은 것도 가상 테두리(::before)로 44pt를 받는다
const CSS = `${B}{--_s:44px;appearance:none;position:relative;display:inline-grid;place-items:center;flex:none;box-sizing:border-box;width:var(--_s);height:var(--_s);margin:0;padding:0;border:0;border-radius:999px;font:inherit;color:var(--tobi-ink);cursor:pointer;-webkit-tap-highlight-color:transparent;--glass-tint:var(--tobi-tint);--glass-bevel:10;--glass-depth:16;--glass-blur:4;--glass-shadow:inset 0 0 0 1px var(--tobi-line),0 6px 16px -8px rgb(0 0 0/.4)}${B}[data-size=sm]{--_s:28px}${B}[data-size=lg]{--_s:56px}${B}::before{content:"";position:absolute;inset:min(0px,calc((var(--_s) - 44px)/2))}${B}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:3px}${B}:is(:disabled,[aria-disabled=true]){opacity:.45;cursor:not-allowed}[data-tobi=icon-button-icon]{display:grid;width:calc(var(--_s)*.46);height:calc(var(--_s)*.46);pointer-events:none}[data-tobi=icon-button-icon] svg{width:100%;height:100%}@media (forced-colors:active){${B}{border:1px solid ButtonText;color:ButtonText}}`

export type IconButtonProps = Omit<RootProps, 'children' | 'aria-label'> & {
  /** 무엇을 하는가. 이 단추의 이름이다 (예: "Share"). */
  label: string
  /** 아이콘. 읽는 프로그램에는 숨긴다. */
  children?: ReactNode
  /** 28, 44, 56px. 작은 것도 누름 영역은 44pt. 기본 `md`. */
  size?: 'sm' | 'md' | 'lg'
  /** 유리 옵션. */
  glass?: Partial<GlassOptions>
  /** 젤 같은 누름. 기본 켜짐. */
  press?: boolean | Partial<PressOptions>
}

/** 아이콘만 있는 둥근 유리 단추. 이름(`label`)은 꼭 준다. 동작은 UI SDK의 Button. */
export function IconButton({ label, size = 'md', glass, press = true, children, ref, ...props }: IconButtonProps): ReactElement {
  const local = useGlass<HTMLButtonElement>(glass, press)
  const merged = useMergedRef(ref, local)
  return (
    <>
      <Tokens />
      <Style name="icon-button" css={CSS} />
      <Root {...props} aria-label={label} data-tobi="icon-button" data-size={size} ref={merged}>
        <span data-tobi="icon-button-icon" aria-hidden="true">
          {children}
        </span>
      </Root>
    </>
  )
}
