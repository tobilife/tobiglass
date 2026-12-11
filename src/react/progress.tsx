import { Children, isValidElement, type ComponentProps, type ReactElement } from 'react'

import { Style } from './parts'
import { Progress as Root, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue } from './sdk/progress'
import { Tokens } from './tokens'

const P = '[data-tobi=progress]'
// 템플릿 40(올리기 진행): 이름과 퍼센트가 한 줄, 아래에 가는 홈과 강조색 막대. 유리는 쓰지 않는다: 막대가 너무 가늘다
const CSS = `${P}{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:baseline;gap:8px 12px;min-width:0;color:var(--tobi-ink);font-size:14px}${P} [data-slot=progress-label]{font-weight:600}${P} [data-slot=progress-value]{color:var(--tobi-soft);font-variant-numeric:tabular-nums}${P} [data-slot=progress-track]{grid-column:1/-1;position:relative;height:var(--progress-height,8px);border-radius:999px;overflow:hidden;background:var(--tobi-well);box-shadow:inset 0 0 0 1px var(--tobi-edge)}${P} [data-slot=progress-indicator]{height:100%;border-radius:inherit;background:linear-gradient(90deg,color-mix(in srgb,var(--tobi-accent) 70%,#fff),var(--tobi-accent));transition:width .3s cubic-bezier(.2,.7,.2,1)}${P} [data-slot=progress-indicator][data-complete]{background:var(--tobi-success)}${P} [data-slot=progress-indicator][data-indeterminate]{width:35%;animation:tobi-progress 1.4s ease-in-out infinite}@keyframes tobi-progress{from{translate:-100%}to{translate:290%}}@media (prefers-reduced-motion:reduce){${P} [data-slot=progress-indicator]{transition:none}${P} [data-slot=progress-indicator][data-indeterminate]{width:100%;opacity:.45;animation:none}}@media (forced-colors:active){${P} [data-slot=progress-track]{border:1px solid CanvasText}${P} [data-slot=progress-indicator]{background:Highlight}}`

export type ProgressProps = ComponentProps<typeof Root>

/**
 * 라벨과 값을 children으로 넣으면 막대는 그 뒤에 붙는다. children이 없으면 막대만: 이름은 `aria-label`로.
 * children이 없으면 막대만 그린다: 이름은 `aria-label`로.
 */
export function Progress({ children, ...props }: ProgressProps): ReactElement {
  return (
    <>
      <Tokens />
      <Style name="progress" css={CSS} />
      <Root {...props} data-tobi="progress">
        {typeof children === 'function' ? (
          children
        ) : (
          <>
            {children}
            {/* 막대를 직접 넣지 않았으면 라벨과 값 뒤에 기본 막대를 붙인다 */}
            {!Children.toArray(children).some((child) => isValidElement(child) && child.type === ProgressTrack) && (
              <ProgressTrack>
                <ProgressIndicator />
              </ProgressTrack>
            )}
          </>
        )}
      </Root>
    </>
  )
}

export { ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue }
