import type { ReactElement } from 'react'

import { Style } from './parts'
import { Slider as Root, SliderControl, SliderIndicator, SliderThumb, SliderTrack, type SliderThumbState } from './sdk/range-slider'
import { Tokens } from './tokens'

const R = '[data-tobi=range-slider]'
const T = `${R} .thumb`
// 레일 위에 채움(두 손잡이 사이)과 흰 손잡이 둘. 손잡이는 28px로 보이고 ::before로 44pt를 누른다.
// UI SDK가 손잡이를 값의 한가운데에 놓으므로(가운데 정렬) 양 끝에 손잡이 반만큼 안쪽 여백을 둔다
const CSS = `${R}{display:block;box-sizing:border-box;width:var(--range-slider-width,240px);max-width:100%;height:44px;padding-inline:14px;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}${R} .control{position:relative;height:100%;cursor:pointer}${R} .rail{position:absolute!important;inset-inline:0;top:50%;height:6px;margin-top:-3px;border-radius:999px;background:var(--range-slider-rail,rgb(120 120 128/.3))}${R} .fill{border-radius:inherit;background:var(--range-slider-fill,var(--tobi-accent))}${T}{box-sizing:border-box;width:28px;height:28px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgb(0 0 0/.22),0 4px 10px rgb(0 0 0/.14);transition:scale var(--tobi-dur-1,.15s)}${T}::before{content:"";position:absolute;inset:-8px;border-radius:50%}${T}[data-dragging]{scale:1.15}${T}:has(:focus-visible){outline:2px solid var(--tobi-accent);outline-offset:2px}${R}[data-disabled]{opacity:.45}${R}[data-disabled] .control{cursor:not-allowed}@media (prefers-reduced-motion:reduce){${T}{transition:none}}@media (prefers-reduced-transparency:reduce){${R} .rail{background:light-dark(#c7c7cc,#48484a)}}@media (forced-colors:active){${R} .rail{border:1px solid CanvasText}${R} .fill{background:Highlight}${T}{forced-color-adjust:none;background:CanvasText}${T}:has(:focus-visible){outline-color:Highlight}}`

type RootProps = Parameters<typeof Root<[number, number]>>[0]

export type RangeSliderProps = Omit<RootProps, 'orientation' | 'thumbAlignment' | 'children'> & {
  /** 두 손잡이의 이름. 기본 `['Minimum', 'Maximum']`. 묶음 이름은 `aria-label`로 준다. */
  thumbLabels?: [string, string]
  /** 두 값을 따로 보낼 폼 이름, 예를 들어 `['min_price', 'max_price']`. `name`은 둘을 `"20/80"`처럼 한 값으로 보낸다. */
  names?: [string, string]
}

/**
 * 손잡이 둘로 범위를 고르는 가로 슬라이더. 동작(손잡이마다 따로 이름 붙은 range 입력, 화살표·Page·Home/End,
 * 손잡이 사이 최소 간격 `minStepsBetweenThumbs`, 서로 넘지 않음, 폼 값, RTL)은 UI SDK의 Slider.
 */
export function RangeSlider({ thumbLabels = ['Minimum', 'Maximum'], names, min = 0, max = 100, value, defaultValue, ...props }: RangeSliderProps): ReactElement {
  // 손잡이 하나: 이름은 안의 range 입력에, 따로 보낼 값은 숨은 칸에
  const thumb = (index: 0 | 1): ReactElement => (
    <SliderThumb index={index} className="thumb" aria-label={thumbLabels[index]}>
      {names ? (state: SliderThumbState) => <input type="hidden" name={names[index]} value={state.thumbValue} disabled={state.disabled} /> : null}
    </SliderThumb>
  )
  return (
    <>
      <Tokens />
      <Style name="range-slider" css={CSS} />
      <Root<[number, number]> {...props} min={min} max={max} value={value} defaultValue={value === undefined ? (defaultValue ?? ([min, max] as [number, number])) : undefined} data-tobi="range-slider">
        <SliderControl className="control">
          <SliderTrack className="rail">
            <SliderIndicator className="fill" />
          </SliderTrack>
          {thumb(0)}
          {thumb(1)}
        </SliderControl>
      </Root>
    </>
  )
}
