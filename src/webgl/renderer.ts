import { CURVE_SAMPLES, FRAGMENT, VERTEX } from './shader'

/** 셰이더 한 번 그리기에 드는 값. 좌표·크기는 CSS px. */
export interface DrawParams {
  /** 유리 테두리 상자의 뷰포트 위치와 레이아웃 크기. */
  glass: [number, number, number, number]
  /** 화면에 보이는 크기 / 레이아웃 크기. */
  zoom: [number, number]
  /** 캔버스(안쪽 상자)가 테두리 상자에서 떨어진 거리. */
  origin: [number, number]
  radii: readonly [number, number, number, number]
  /** 출력 화소 수와 CSS px 하나의 화소 수. */
  width: number
  height: number
  scale: number
  bevel: number
  curve: Float32Array
  dispersion: number
  /** 뒤 그림 흐림 (CSS px). */
  blur: number
  saturate: number
  brightness: number
  /** 틴트 (0–1, 프리멀티플라이 아님). */
  tint: [number, number, number, number]
  specular: number
  light: number
}

const NAMES = ['uPage', 'uPageRect', 'uGlass', 'uRadii', 'uTint', 'uZoom', 'uOrigin', 'uSize', 'uLight', 'uScale', 'uBevel', 'uDisp', 'uLod', 'uSat', 'uBright', 'uSpec', 'uLine', 'uCurve'] as const
type Name = (typeof NAMES)[number]

/**
 * 공유 WebGL2 문맥 하나. 페이지 그림을 텍스처 하나로 올려 두고, 유리마다 셰이더로 그린다.
 * 문맥은 OffscreenCanvas에 있어 DOM에 붙지 않는다. 그린 직후 유리의 2D 캔버스가 drawImage로 옮겨 간다:
 * WebKit은 WebGL OffscreenCanvas의 transferToImageBitmap이 빈 그림을 준다 (CI에서 잼, drawImage는 된다).
 */
export class Renderer {
  readonly canvas: OffscreenCanvas
  private gl: WebGL2RenderingContext
  private loc = {} as Record<Name, WebGLUniformLocation | null>
  private texture: WebGLTexture | null = null
  private pageRect: [number, number, number, number] = [0, 0, 1, 1]
  /** 페이지 그림 화소 수 / CSS px. */
  private pageScale = 1
  lost = false
  /** 텍스처 한 변의 최대 화소 수. */
  maxTexture = 4096

  private constructor(canvas: OffscreenCanvas, gl: WebGL2RenderingContext) {
    this.canvas = canvas
    this.gl = gl
  }

  /** 문맥을 만든다. WebGL2가 없거나 셰이더가 실패하면 null. */
  static create(onLost: () => void): Renderer | null {
    if (typeof OffscreenCanvas !== 'function') return null
    const canvas = new OffscreenCanvas(1, 1)
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false }) as WebGL2RenderingContext | null
    if (!gl) return null
    const renderer = new Renderer(canvas, gl)
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      renderer.lost = true
      onLost()
    })
    return renderer.init() ? renderer : null
  }

  private init(): boolean {
    const gl = this.gl
    const shader = (type: number, source: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, source)
      gl.compileShader(s)
      return s
    }
    const program = gl.createProgram()!
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX))
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false
    gl.useProgram(program)
    this.maxTexture = (gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) || 4096
    for (const name of NAMES) this.loc[name] = gl.getUniformLocation(program, name === 'uCurve' ? 'uCurve[0]' : name)
    this.texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, this.texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.uniform1i(this.loc.uPage, 0)
    gl.disable(gl.BLEND)
    return true
  }

  /**
   * 페이지 그림을 올린다. `rect`는 그림이 덮는 뷰포트 영역 (CSS px), `scale`은 CSS px 하나의 화소 수.
   * 그림에 교차 출처 화소가 섞였으면 브라우저가 막는다 (SecurityError): 그대로 던진다.
   */
  upload(source: TexImageSource, rect: [number, number, number, number], scale: number): void {
    const gl = this.gl
    gl.bindTexture(gl.TEXTURE_2D, this.texture)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    // 흐림은 밉맵 단계로 읽는다: 화소마다 여러 번 읽지 않아도 된다
    gl.generateMipmap(gl.TEXTURE_2D)
    this.pageRect = rect
    this.pageScale = scale
  }

  /** 올린 그림이 지금 덮는 뷰포트 영역 (문서가 스크롤하면 그림은 그대로 두고 자리만 옮긴다). */
  place(rect: [number, number, number, number]): void {
    this.pageRect = rect
  }

  /** 유리 하나를 그리고 그 캔버스를 돌려준다 (다음 그리기 전에 옮겨야 한다). 문맥을 잃었으면 null. */
  draw(p: DrawParams): OffscreenCanvas | null {
    if (this.lost) return null
    const gl = this.gl
    const { loc } = this
    const w = Math.max(1, p.width)
    const h = Math.max(1, p.height)
    if (this.canvas.width !== w) this.canvas.width = w
    if (this.canvas.height !== h) this.canvas.height = h
    gl.viewport(0, 0, w, h)
    gl.uniform4fv(loc.uPageRect, this.pageRect)
    gl.uniform4fv(loc.uGlass, p.glass)
    gl.uniform4f(loc.uRadii, p.radii[0], p.radii[1], p.radii[2], p.radii[3])
    gl.uniform4fv(loc.uTint, p.tint)
    gl.uniform2fv(loc.uZoom, p.zoom)
    gl.uniform2fv(loc.uOrigin, p.origin)
    gl.uniform2f(loc.uSize, w, h)
    const rad = (p.light * Math.PI) / 180
    gl.uniform2f(loc.uLight, Math.sin(rad), -Math.cos(rad))
    gl.uniform1f(loc.uScale, p.scale)
    gl.uniform1f(loc.uBevel, p.bevel)
    gl.uniform1f(loc.uDisp, p.dispersion)
    // 흐림 반경을 페이지 그림의 화소로 바꿔 밉맵 단계로: 0.5px는 거의 그대로, 10px면 몇 단계 위
    gl.uniform1f(loc.uLod, Math.log2(1 + p.blur * this.pageScale * Math.max(p.zoom[0], p.zoom[1])))
    gl.uniform1f(loc.uSat, p.saturate)
    gl.uniform1f(loc.uBright, p.brightness)
    gl.uniform1f(loc.uSpec, p.specular)
    gl.uniform1f(loc.uLine, 1.5)
    gl.uniform1fv(loc.uCurve, p.curve.length === CURVE_SAMPLES ? p.curve : new Float32Array(CURVE_SAMPLES))
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, this.texture)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    return this.canvas
  }
}
