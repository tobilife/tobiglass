// 컨트롤 전역 파일(tobiglass.controls.global.js)을 묶을 때만 '../dom/glass'와 '../core/spring' 자리에 들어간다 (tsup.config.ts의 플러그인).
// 유리 엔진은 먼저 붙은 tobiglass.global.js의 것(window.TobiGlass)을 함께 쓴다: 굴절 맵, 필터, 예산을 두 번 싣지도 두 벌 두지도 않는다.
// 모듈 빌드(tobiglass/elements)는 이 파일을 쓰지 않는다.
import type { GlassHandle, GlassOptions } from '../dom/glass'

interface Engine {
  attachGlass(element: HTMLElement, options?: Partial<GlassOptions>): GlassHandle
  batchGlass?(run: () => void): void
  prefersReducedMotion(): boolean
}

const engine = (): Engine | undefined => (globalThis as { TobiGlass?: Engine }).TobiGlass

/** 전역 번들이 없으면(컨트롤 파일만 넣은 페이지) 유리 없이 그린다. */
export function attachGlass(element: HTMLElement, options?: Partial<GlassOptions>): GlassHandle {
  return engine()?.attachGlass(element, options) ?? { element, mode: 'off', ready: Promise.resolve(), update() {}, refresh() {}, destroy() {} }
}

export function batchGlass(run: () => void): void {
  const batch = engine()?.batchGlass
  if (batch) batch(run)
  else run()
}

export function prefersReducedMotion(): boolean {
  const own = engine()
  if (own) return own.prefersReducedMotion()
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}
