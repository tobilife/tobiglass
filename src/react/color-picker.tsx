import type { ComponentProps, ReactElement } from 'react'

import { WELL_CSS } from '../dom/skins/well'
import { lightCss, Style } from './parts'
import {
  ColorPicker as Root,
  ColorPickerArea as Area,
  ColorPickerAreaCanvas as AreaCanvas,
  ColorPickerAreaThumb as AreaThumb,
  ColorPickerEyeDropper as EyeDropper,
  ColorPickerInput as Input,
  ColorPickerSlider as Track,
  ColorPickerSliderThumb as TrackThumb,
  ColorPickerSwatch as Swatch,
  ColorPickerSwatches as Presets,
  ColorPickerSwatchItem as Preset,
} from './sdk/color-picker'
import { Tokens } from './tokens'

const P = '[data-tobi=color-picker]'
const K = `${P} .knob`
const RING = 'outline:2px solid var(--tobi-accent);outline-offset:2px'
// 면(채도×밝기), 색상·알파 막대, 지금 색 견본, 스포이트, 색 값 칸, 미리 정한 색. 유리는 쓰지 않는다: 색이 곧 내용이다.
// 손잡이는 28px 흰 고리(테두리 3px)로 보이고 ::before로 44pt를 누른다(안쪽 22px에서 사방 11px). 막대도 ::before로 위아래 44pt. 막대 사이 16px라 누름 영역이 겹치지 않는다.
// UI SDK는 손잡이를 inset-inline-start로 놓는다: 가운데로 당기는 translate는 글 방향에 따라 뒤집는다.
// 강제 색에서도 색은 지킨다(forced-color-adjust:none), 테두리와 초점만 시스템 색
const CSS = `${lightCss(WELL_CSS, 'color-picker-input')}${P}{--_k:repeating-conic-gradient(light-dark(#d4d4d8,#52525b) 0 25%,light-dark(#fff,#27272a) 0 50%) 0 0/10px 10px;display:grid;gap:16px;box-sizing:border-box;width:var(--color-picker-width,240px);max-width:100%;color:var(--tobi-ink)}${P}[data-disabled]{opacity:.55}${P} .area{height:var(--color-picker-height,160px);border-radius:12px;background:var(--color-area-background,var(--_k));box-shadow:inset 0 0 0 1px rgb(0 0 0/.1);cursor:crosshair}${P} .area>canvas{border-radius:inherit}${P} .row{display:flex;align-items:center;gap:12px}${P} .tracks{display:grid;flex:1;gap:16px;min-width:0}${P} .track{height:28px;border-radius:999px;background:var(--color-slider-background);box-shadow:inset 0 0 0 1px rgb(0 0 0/.1);cursor:pointer}${P} .track[data-channel=alpha]{background:var(--color-slider-background),var(--_k)}${P} .track::before{content:"";position:absolute;inset:-8px 0}${K}{box-sizing:border-box;width:28px;height:28px;border:3px solid #fff;border-radius:50%;background:var(--color-picker-color);box-shadow:0 0 0 1px rgb(0 0 0/.3),0 2px 6px rgb(0 0 0/.3);translate:-50% -50%;cursor:grab}${K}:dir(rtl){translate:50% -50%}${P} .track>.knob{top:50%}${K}::before{content:"";position:absolute;inset:-11px;border-radius:50%}${K}:focus-visible{${RING}}${K}[data-out-of-gamut]{border-style:dashed}${P} :is(.area,.track,.knob)[data-disabled]{cursor:not-allowed}${P} .swatch{flex:none;width:44px;height:44px;border-radius:12px;background:linear-gradient(var(--color-picker-color),var(--color-picker-color)),var(--_k);box-shadow:inset 0 0 0 1px rgb(0 0 0/.1)}${P} .dropper{appearance:none;display:grid;place-items:center;flex:none;box-sizing:border-box;width:44px;height:44px;margin:0;padding:0;border:1px solid var(--tobi-edge);border-radius:14px;background:var(--tobi-well);color:inherit;cursor:pointer}${P} .dropper[data-unsupported]{display:none}${P} .dropper:disabled{cursor:not-allowed}${P} .dropper svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}${P} .dropper:focus-visible{${RING}}[data-tobi=color-picker-input]{flex:1;min-width:0;font-variant-numeric:tabular-nums}${P} .presets{display:flex;flex-wrap:wrap;gap:4px}${P} .preset{appearance:none;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;margin:0;padding:0;border:0;border-radius:50%;background:none;cursor:pointer}${P} .preset::before{content:"";width:32px;height:32px;border-radius:50%;background:var(--color-picker-color);box-shadow:inset 0 0 0 1px rgb(0 0 0/.14)}${P} .preset[data-selected]{box-shadow:inset 0 0 0 2px var(--tobi-ink)}${P} .preset:focus-visible{${RING}}@media (prefers-reduced-transparency:reduce){${P} .dropper,[data-tobi=color-picker-input]{background:Canvas}}@media (forced-colors:active){${P} :is(.area,.track,.swatch,.knob),${P} .preset::before{forced-color-adjust:none}${P} :is(.area,.track,.swatch){box-shadow:0 0 0 1px CanvasText}${K}:focus-visible,${P} .preset:focus-visible{outline:3px solid Highlight}${P} .preset[data-selected]{outline:2px solid Highlight}${P} .dropper{border-color:ButtonText;color:ButtonText}}`

type RootProps = ComponentProps<typeof Root>

export type ColorPickerProps = Omit<RootProps, 'children'> & {
  /** 알파(불투명도) 막대를 보인다. 기본 `true`. */
  alpha?: boolean
  /** 미리 정한 색들, 아무 CSS 색이나. 주면 아래에 목록(listbox)으로 보인다. */
  swatches?: string[]
  /** 색 값 칸의 이름. 기본 "Color value". */
  inputLabel?: string
  /** 스포이트 단추의 이름. 기본 "Pick from screen". */
  eyeDropperLabel?: string
  /** 미리 정한 색 목록의 이름. 기본 "Presets". */
  swatchesLabel?: string
}

/**
 * 색 고르기. 동작(면과 막대의 손잡이를 끌기·화살표·Shift·Page·Home/End, 아무 CSS 색을 읽는 값 칸, 스포이트, 미리 정한 색,
 * 색역, 폼 값)은 UI SDK의 ColorPicker. 손잡이와 견본은 "Hue", "vivid red"처럼 영어 이름을 스스로 가진다.
 * 스포이트는 브라우저에 EyeDropper가 있을 때만 보인다. 묶음 이름은 `aria-label`로 준다.
 */
export function ColorPicker({ alpha = true, swatches, inputLabel = 'Color value', eyeDropperLabel = 'Pick from screen', swatchesLabel = 'Presets', ...props }: ColorPickerProps): ReactElement {
  // 기울기로 그릴 수 없는 면(OKLCH, sRGB)은 캔버스가 칠한다
  const canvas = props.space === 'oklch' || props.space === 'srgb'
  return (
    <>
      <Tokens />
      <Style name="color-picker" css={CSS} />
      <Root {...props} data-tobi="color-picker">
        <Area className="area">
          {canvas && <AreaCanvas />}
          <AreaThumb className="knob" />
        </Area>
        <div className="row">
          <div className="tracks">
            <Track channel="hue" className="track">
              <TrackThumb className="knob" />
            </Track>
            {alpha && (
              <Track channel="alpha" className="track">
                <TrackThumb className="knob" />
              </Track>
            )}
          </div>
          <Swatch className="swatch" />
        </div>
        <div className="row">
          <EyeDropper className="dropper" aria-label={eyeDropperLabel}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M14.5 5.5l4 4M4 20l1-4 9.5-9.5 3 3L8 19z" />
              <path d="M15 4l1.6-1.6a2.1 2.1 0 013 3L18 7" />
            </svg>
          </EyeDropper>
          <Input aria-label={inputLabel} data-tobi="color-picker-input" />
        </div>
        {swatches && swatches.length > 0 && (
          <Presets className="presets" aria-label={swatchesLabel}>
            {swatches.map((color) => (
              <Preset key={color} value={color} className="preset" />
            ))}
          </Presets>
        )}
      </Root>
    </>
  )
}
