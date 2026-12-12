import type { ComponentProps, CSSProperties, ReactElement } from 'react'

import { Style } from './parts'
import { Radio, RadioGroup as Root } from './sdk/color-swatches'
import { Tokens } from './tokens'

const R = '[data-tobi=color-swatches]'
const I = '[data-tobi=color-swatch]'
// 견본 하나가 44pt 동그라미 단추(라디오), 안에 32px 색 칩. 고른 견본은 바깥 고리와 체크 표시로 알린다: 색만으로 나누지 않는다.
// 체크는 선 둘(어두운 테두리 위에 흰 선)이라 어떤 색 위에서도 보인다. 강제 색에서는 칩의 색은 지키고(색이 곧 내용이다)
// 고른 견본을 Highlight 외곽선, 체크를 CanvasText로 그린다
const CSS = `${R}{position:relative;display:flex;flex-wrap:wrap;gap:4px}${I}{appearance:none;position:relative;display:grid;place-items:center;flex:none;box-sizing:border-box;width:44px;height:44px;margin:0;padding:0;border:0;border-radius:50%;background:none;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:box-shadow var(--tobi-dur-1,.15s)}${I}>*{grid-area:1/1;pointer-events:none}${I}>.chip{width:32px;height:32px;border-radius:50%;background:var(--_c);box-shadow:inset 0 0 0 1px light-dark(rgb(0 0 0/.14),rgb(255 255 255/.2))}${I}>svg{width:20px;height:20px;fill:none;stroke-linecap:round;stroke-linejoin:round;opacity:0;transition:opacity var(--tobi-dur-1,.15s)}${I}>svg>path{stroke:rgb(0 0 0/.5);stroke-width:5}${I}>svg>path+path{stroke:#fff;stroke-width:2.6}${I}[data-checked]{box-shadow:inset 0 0 0 2px var(--tobi-ink)}${I}[data-checked]>svg{opacity:1}${I}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px}${I}[data-disabled]{opacity:.4;cursor:not-allowed}@media (prefers-reduced-motion:reduce){${I},${I}>svg{transition:none}}@media (forced-colors:active){${I}>.chip,${I}>svg{forced-color-adjust:none}${I}>.chip{box-shadow:0 0 0 1px CanvasText}${I}[data-checked]{outline:2px solid Highlight;outline-offset:0}${I}:focus-visible{outline:3px solid Highlight;outline-offset:2px}${I}>svg>path{stroke:Canvas}${I}>svg>path+path{stroke:CanvasText}}`

export type ColorSwatchesProps<T extends string = string> = Parameters<typeof Root<T>>[0]

/**
 * 색 견본 중 하나를 고르는 라디오 묶음. 동작(탭 자리 하나, 글 방향을 따르는 화살표, 폼 값)은 UI SDK의 RadioGroup.
 * 묶음에는 `aria-label`로 이름을, 견본마다 `label`로 색 이름을 준다.
 */
export function ColorSwatches<T extends string = string>(props: ColorSwatchesProps<T>): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="color-swatches" css={CSS} />
      <Root<T> {...props} data-tobi="color-swatches" />
    </>
  )
}

export type ColorSwatchProps = Omit<ComponentProps<typeof Radio>, 'children' | 'aria-label'> & {
  /** 화면 읽기 프로그램이 읽는 색 이름, 예를 들어 "Ocean blue". 마우스를 올리면 풍선 도움말로도 보인다. */
  label: string
  /** 칩의 CSS 색. 없으면 `value`. */
  color?: string
}

/** 견본 하나: 색 칩과, 골랐을 때 보이는 체크 표시. 이름은 `label`, 폼 값은 `value`. */
export function ColorSwatch({ label, color, value, ...props }: ColorSwatchProps): ReactElement {
  return (
    <Radio {...props} value={value} aria-label={label} title={label} data-tobi="color-swatch">
      <span className="chip" style={{ '--_c': color ?? value } as CSSProperties} />
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </Radio>
  )
}
