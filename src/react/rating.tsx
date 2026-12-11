import type { ComponentProps, ReactElement } from 'react'

import { Style } from './parts'
import { Rating as Root, RatingItem } from './sdk/rating'
import { Tokens } from './tokens'

const R = '[data-tobi=rating]'
const S = '[data-tobi=rating-star]'
const F = '[data-tobi=rating-fill]'
// 별 하나에 그림 둘: 빈 별(테두리)과 칠한 별. 칠한 별을 --rating-fill(0~1)만큼 글 시작 쪽부터 잘라 보인다.
// 색만으로 나누지 않는다: 빈 별은 테두리, 찬 별은 면이다. 누름 영역은 별 하나가 44pt(반 별이면 48pt를 둘로)
const CSS = `${R}{--_s:var(--rating-size,44px);display:inline-flex;vertical-align:middle;color:var(--rating-color,light-dark(#c27c00,#ffd60a))}${R}[data-step=part]{--_s:var(--rating-size,48px)}${R}[data-readonly]{--_s:var(--rating-size,22px)}${S}{display:grid;place-items:center;flex:none;width:var(--_s);height:var(--_s)}${S}>svg{grid-area:1/1;width:72%;height:72%;pointer-events:none}[data-tobi=rating-empty]{fill:none;stroke:var(--tobi-soft);stroke-width:1.6;stroke-linejoin:round}${S}[data-filled]>[data-tobi=rating-empty]{opacity:0}${F}{fill:currentColor;clip-path:inset(0 calc(100% - var(--rating-fill,0)*100%) 0 0);transition:clip-path .18s ease-out}${S}:dir(rtl)>${F}{clip-path:inset(0 0 0 calc(100% - var(--rating-fill,0)*100%))}${R} [data-slot=rating-radio]{cursor:pointer;border-radius:10px;-webkit-tap-highlight-color:transparent}${R} [data-slot=rating-radio]:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:-3px}${R}[data-disabled]{opacity:.45}${R}[data-disabled] [data-slot=rating-radio]{cursor:not-allowed}@media (prefers-reduced-motion:reduce){${F}{transition:none}}@media (forced-colors:active){[data-tobi=rating-empty]{stroke:CanvasText}${F}{fill:Highlight}}`

const STAR = 'M12 2.8l2.85 5.78 6.38.93-4.62 4.5 1.09 6.36L12 17.37l-5.7 3 1.09-6.36-4.62-4.5 6.38-.93z'

/** 읽기 전용 별점의 이름: "Rated 4.2 out of 5" */
const ratedLabel = (value: number, max: number): string => `Rated ${value} out of ${max}`

export type RatingProps = Omit<ComponentProps<typeof Root>, 'children'>

/**
 * 별점. 별마다(반 별이면 반쪽마다) 라디오 하나: 화살표로 고르고(오른쪽에서 왼쪽 쓰기에서는 뒤집혀), 탭 자리는 하나.
 * 동작(키보드, 포인터 미리보기, 폼 값, 반 별, 읽기 전용 그림)은 UI SDK의 Rating.
 * 고르는 별점은 `aria-label`로 이름을 준다. 읽기 전용은 "Rated 4.2 out of 5"처럼 점수가 이름이 된다.
 */
export function Rating({ step = 1, readOnly, getValueLabel, ...props }: RatingProps): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="rating" css={CSS} />
      <Root
        {...props}
        step={step}
        readOnly={readOnly}
        getValueLabel={getValueLabel ?? (readOnly ? ratedLabel : undefined)}
        data-tobi="rating"
        data-step={step < 1 ? 'part' : undefined}
      >
        <RatingItem data-tobi="rating-star">
          <svg viewBox="0 0 24 24" aria-hidden="true" data-tobi="rating-empty">
            <path d={STAR} />
          </svg>
          <svg viewBox="0 0 24 24" aria-hidden="true" data-tobi="rating-fill">
            <path d={STAR} />
          </svg>
        </RatingItem>
      </Root>
    </>
  )
}
