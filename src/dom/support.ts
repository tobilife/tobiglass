let override: boolean | null = null
let detected: boolean | null = null

/**
 * 감지 결과를 덮어쓴다. `null`이면 자동 감지로 돌아간다.
 * 다른 엔진이 SVG backdrop 필터를 지원하게 되면 `true`로 켤 수 있다.
 */
export function setRefractionSupport(value: boolean | null): void {
  override = value
}

interface UADataLike {
  brands?: { brand: string }[]
}

/**
 * `backdrop-filter: url(#svg-filter)`가 실제로 그려지는 엔진인지.
 * 문법만 받아들이고 그리지 않는 엔진이 있어 `CSS.supports`만으로는 부족하다: Chromium 계열만 믿는다.
 */
export function supportsRefraction(): boolean {
  if (override !== null) return override
  if (detected !== null) return detected
  detected = detect()
  return detected
}

function detect(): boolean {
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function' || typeof navigator === 'undefined') return false
  if (!CSS.supports('backdrop-filter', 'url(#a)')) return false
  const brands = (navigator as Navigator & { userAgentData?: UADataLike }).userAgentData?.brands
  if (brands?.length) return brands.some((b) => b.brand === 'Chromium')
  // iOS의 Chrome(CriOS)은 WebKit이므로 "Chrome/" 토큰이 없다
  // 헤드리스는 "HeadlessChrome/" 이다 (비보안 문맥에는 userAgentData 가 없다)
  return /(?:\b|Headless)(Chrome|Chromium)\//.test(navigator.userAgent)
}

export function supportsBackdropFilter(): boolean {
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') return false
  return CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)')
}
