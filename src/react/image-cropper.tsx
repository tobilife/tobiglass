import { useRef, type ComponentProps, type ReactElement } from 'react'

import type { GlassOptions } from '../dom/glass'
import { Style } from './parts'
import { Tokens } from './tokens'
import { useGlass } from './use-glass'
import {
  ImageCropper as Root,
  ImageCropperGrid,
  ImageCropperHandle,
  ImageCropperImage,
  ImageCropperSelection,
  ImageCropperViewport,
  ImageCropperZoom,
  type ImageCrop,
  type ImageCropperHandlePosition,
} from './sdk/image-cropper'

export { cropImage, type CropImageOptions } from './sdk/image-cropper'

const R = '[data-tobi=image-cropper]'
const V = '[data-tobi=image-cropper-viewport]'
const S = '[data-tobi=image-cropper-selection]'
const G = '[data-tobi=image-cropper-grid]'
const H = '[data-tobi=image-cropper-handle]'
const T = '[data-tobi=image-cropper-tools]'
const Z = '[data-tobi=image-cropper-zoom]'
// 뷰포트 안쪽(content-box)이 그림 비율을 따른다: UI SDK가 --image-cropper-aspect-ratio를 적고, 여백 14px은 모서리 손잡이 자리다.
// 선택 바깥은 아주 큰 그림자로 어둡게 하고(뷰포트가 잘라 낸다), 삼분할 선은 끄는 동안만(data-dragging) 보인다.
// 모서리 손잡이는 24px 유리 렌즈, 누름 영역은 ::before로 44px. 선택과 손잡이에는 display를 주지 않는다: 그림이 오기 전 hidden을 지킨다
const CSS = `${R}{display:grid;gap:8px;color:var(--tobi-ink)}${V}{box-sizing:content-box;width:calc(100% - 28px);padding:14px;aspect-ratio:var(--image-cropper-aspect-ratio,4/3);border-radius:var(--image-cropper-radius,18px);background:light-dark(#e6e6ec,#161618);box-shadow:inset 0 0 0 1px var(--tobi-edge)}[data-tobi=image-cropper-image]{position:absolute;left:14px;top:14px;width:calc(100% - 28px);height:calc(100% - 28px);object-fit:contain}${S}{box-sizing:border-box;border:1.5px solid rgb(255 255 255/.92);box-shadow:0 0 0 100vmax rgb(0 0 0/.5);outline:0}${S}[data-shape=circle],${S}[data-shape=circle] ${G}{border-radius:50%;overflow:hidden}${S}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px}${G}{opacity:0;transition:opacity var(--tobi-dur-1,.15s)}${G}[data-dragging]{opacity:1}${G}::before,${G}::after{content:"";position:absolute;border:0 solid rgb(255 255 255/.6)}${G}::before{inset:0 33.333%;border-inline-width:1px}${G}::after{inset:33.333% 0;border-block-width:1px}${H}{box-sizing:border-box;width:24px;height:24px;border-radius:50%;translate:-50% -50%;-webkit-tap-highlight-color:transparent;--glass-tint:rgb(255 255 255/.2);--glass-bevel:8;--glass-depth:10;--glass-blur:1;--glass-shadow:inset 0 0 0 1.5px rgb(255 255 255/.9),0 2px 8px rgb(0 0 0/.35);transition:scale var(--tobi-dur-1,.15s)}${H}:not([data-tobiglass]){background:#fff;box-shadow:0 1px 4px rgb(0 0 0/.45)}${H}::before{content:"";position:absolute;inset:-10px}${H}:is(:hover,[data-dragging]){scale:1.2}${H}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:3px}${R}[data-disabled] ${H}{opacity:.5;scale:none}${T}{display:flex;align-items:center;gap:10px;color:var(--tobi-soft)}${T} svg{flex:none;width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}${Z}{flex:1;min-width:0;height:44px;margin:0;accent-color:var(--tobi-accent);cursor:pointer}${Z}:focus-visible{outline:2px solid var(--tobi-accent);outline-offset:2px;border-radius:8px}${Z}:disabled{opacity:.45;cursor:not-allowed}@media (prefers-reduced-motion:reduce){${G},${H}{transition:none}}@media (prefers-reduced-transparency:reduce){${S}{box-shadow:0 0 0 100vmax rgb(0 0 0/.82)}${H}:not([data-tobiglass]){box-shadow:0 0 0 1.5px #000}}@media (forced-colors:active){${S}{forced-color-adjust:none;border:2px solid Highlight;box-shadow:none}${S}:focus-visible{outline-color:CanvasText}${G}::before,${G}::after{border-color:Highlight}${H}:not([data-tobiglass]){forced-color-adjust:none;background:Highlight;box-shadow:none}}`

const CORNERS: ImageCropperHandlePosition[] = ['nw', 'ne', 'se', 'sw']

/** 폼 값: 자르기를 JSON 한 줄로. cropImage에 그대로 넘길 수 있다. 그림이 오기 전에는 빈 문자열 */
const text = (c: ImageCrop | null | undefined): string =>
  c ? JSON.stringify({ x: c.x, y: c.y, width: c.width, height: c.height, rotation: c.rotation ?? 0, flipX: !!c.flipX, flipY: !!c.flipY }) : ''

/** 모서리 손잡이 하나: 유리 렌즈. `glass={false}`면 흰 점 */
function Corner({ position, glass }: { position: ImageCropperHandlePosition; glass: Partial<GlassOptions> | false }): ReactElement {
  const lens = useGlass<HTMLDivElement>(glass || {})
  return <ImageCropperHandle position={position} ref={glass === false ? undefined : lens} data-tobi="image-cropper-handle" />
}

/** 줄이기(−)와 키우기(+) 표시. 꾸밈이라 읽는 프로그램에는 숨긴다 */
const Sign = ({ plus }: { plus?: boolean }): ReactElement => (
  <svg viewBox="0 0 24 24" aria-hidden="true" data-tobi={plus ? 'image-cropper-in' : 'image-cropper-out'}>
    <path d={plus ? 'M5 12h14M12 5v14' : 'M5 12h14'} />
  </svg>
)

type RootProps = ComponentProps<typeof Root>

export type ImageCropperProps = Omit<RootProps, 'children' | 'mode'> & {
  /** 그림의 대체 글. 꼭 준다. */
  alt: string
  /** 폼 이름. 자르기를 JSON(`{"x","y","width","height","rotation","flipX","flipY"}`)으로 보낸다. */
  name?: string
  /** 확대 막대를 그린다. 기본 켜짐. */
  zoom?: boolean
  /** 모서리 손잡이 유리. `false`면 흰 점. */
  glass?: Partial<GlassOptions> | false
}

/**
 * 그림 위의 자르기 틀. 끌어서 옮기고, 네 모서리의 유리 렌즈로 크기를 바꾸고, 확대 막대로 당긴다.
 * 동작(끌기, 화살표·Shift, +/−로 확대, R로 돌리기, 비율 고정, aria 값, Escape로 되돌리기)은 UI SDK의 ImageCropper.
 * 자르기는 그림 화소 단위로 `onCropChange`·`onCropCommit`에 오고, `name`을 주면 폼 값이 된다. 이름은 `aria-label`로.
 */
export function ImageCropper({ alt, name, zoom = true, glass = {}, disabled, onCropChange, 'aria-label': label, ...props }: ImageCropperProps): ReactElement {
  const field = useRef<HTMLInputElement | null>(null)
  // 마지막에 적은 폼 값. 다시 그릴 때도 이 값을 넘겨야 React가 숨은 입력을 처음 값으로 되돌리지 않는다
  const value = useRef<string | undefined>(undefined)
  const controlled = props.crop !== undefined
  if (controlled || value.current === undefined) value.current = text(props.crop ?? props.defaultCrop)
  const shown = value.current ?? ''
  return (
    <>
      <Tokens />
      <Style name="image-cropper" css={CSS} />
      <Root
        {...props}
        disabled={disabled}
        aria-label={label ?? (props['aria-labelledby'] ? undefined : 'Crop image')}
        onCropChange={(crop, details) => {
          onCropChange?.(crop, details)
          // 제어할 때는 다음 값이 props로 온다
          if (controlled || details.canceled) return
          value.current = text(crop)
          if (field.current) field.current.value = value.current
        }}
        data-tobi="image-cropper"
      >
        <ImageCropperViewport data-tobi="image-cropper-viewport">
          <ImageCropperImage alt={alt} data-tobi="image-cropper-image" />
          <ImageCropperSelection data-tobi="image-cropper-selection">
            <ImageCropperGrid data-tobi="image-cropper-grid" />
          </ImageCropperSelection>
          {CORNERS.map((position) => (
            <Corner key={position} position={position} glass={glass} />
          ))}
        </ImageCropperViewport>
        {zoom && (
          <div data-tobi="image-cropper-tools">
            <Sign />
            <ImageCropperZoom data-tobi="image-cropper-zoom" />
            <Sign plus />
          </div>
        )}
        {name !== undefined && <input type="hidden" name={name} value={shown} disabled={disabled} ref={field} data-tobi="image-cropper-value" />}
      </Root>
    </>
  )
}
