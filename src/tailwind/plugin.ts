/**
 * tobiglass 의 Tailwind 플러그인. v3(`plugins: [tobiglass]`)과 v4(`@plugin "tobiglass/tailwind"`)에서 같이 쓴다.
 * tailwindcss 를 import 하지 않는다: 플러그인은 `{ handler }` 객체면 충분하다.
 * 유틸리티는 `--glass-*` 사용자 속성만 정한다. 실제 유리는 tobiglass/auto 가 만든다.
 */

type Css = Record<string, string>
type Values = Record<string, string>

interface PluginApi {
  addUtilities(utilities: Record<string, Css>): void
  matchUtilities(
    utilities: Record<string, (value: string, extra: { modifier: string | null }) => Css>,
    options?: { values?: Values; type?: string | string[]; modifiers?: 'any' | Values },
  ): void
  theme(path: string): unknown
}

export interface TailwindPlugin {
  handler: (api: PluginApi) => void
}

const range = (list: readonly number[]): Values => Object.fromEntries(list.map((n) => [String(n), String(n)]))

/** 숫자 옵션과 기본 단계. 임의 값(`glass-depth-[37]`)은 언제나 된다. */
const NUMBERS: Record<string, Values> = {
  bevel: range([0, 2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 40, 48, 64]),
  depth: range([0, 4, 8, 12, 16, 20, 24, 28, 32, 40, 48, 56, 64, 80, 96]),
  ior: range([1, 1.1, 1.2, 1.25, 1.3, 1.33, 1.4, 1.45, 1.5, 1.6, 1.7, 1.75, 1.8, 2, 2.4]),
  dispersion: range([0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5]),
  blur: range([0, 0.5, 1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24]),
  light: range([0, 45, 90, 135, 180, 225, 270, 315]),
}

/** 백분율 옵션: Tailwind 의 saturate-150 처럼 정수 = %. */
const PERCENTS: Record<string, Values> = {
  saturate: Object.fromEntries([0, 50, 80, 100, 120, 140, 160, 180, 200].map((n) => [String(n), `${n}%`])),
  brightness: Object.fromEntries([90, 95, 100, 103, 105, 110, 120].map((n) => [String(n), `${n}%`])),
  specular: Object.fromEntries([0, 20, 40, 60, 80, 100].map((n) => [String(n), `${n}%`])),
}

/** `{ sky: { 500: '#…' } }` → `{ 'sky-500': '#…' }` */
function flatten(colors: unknown, prefix = ''): Values {
  const out: Values = {}
  if (!colors || typeof colors !== 'object') return out
  for (const [key, value] of Object.entries(colors as Record<string, unknown>)) {
    const name = key === 'DEFAULT' ? prefix.replace(/-$/, '') : `${prefix}${key}`
    if (typeof value === 'string') out[name] = value
    else Object.assign(out, flatten(value, `${name}-`))
  }
  return out
}

/** 투명도 수식어(`/10`, `/[15%]`)를 color-mix 로 섞는다. */
function mix(color: string, modifier: string | null): string {
  if (!modifier) return color
  const raw = modifier.startsWith('[') ? modifier.slice(1, -1) : modifier
  const amount = raw.endsWith('%') ? raw : `${Number(raw)}%`
  if (!/^\d+(\.\d+)?%$/.test(amount)) return color
  return `color-mix(in oklab, ${color} ${amount}, transparent)`
}

const plugin: TailwindPlugin = {
  handler({ addUtilities, matchUtilities, theme }) {
    addUtilities({
      '.tobi-glass': { '--tobiglass-class': '1' },
      '.tobi-press': { '--tobiglass-press': '1' },
      '.glass-profile-convex': { '--glass-profile': 'convex' },
      '.glass-profile-circle': { '--glass-profile': 'circle' },
      '.glass-profile-lip': { '--glass-profile': 'lip' },
      '.glass-auto': { '--glass-mode': 'auto' },
      '.glass-refract': { '--glass-mode': 'refract' },
      '.glass-frost': { '--glass-mode': 'frost' },
      '.glass-off': { '--glass-mode': 'off' },
    })
    for (const [key, values] of Object.entries(NUMBERS))
      matchUtilities({ [`glass-${key}`]: (value) => ({ [`--glass-${key}`]: value }) }, { values, type: 'number' })
    for (const [key, values] of Object.entries(PERCENTS))
      matchUtilities({ [`glass-${key}`]: (value) => ({ [`--glass-${key}`]: value }) }, { values, type: ['number', 'percentage'] })
    const colors = flatten(theme('colors'))
    matchUtilities(
      {
        'glass-tint': (value, { modifier }) => ({ '--glass-tint': mix(value, modifier) }),
        'glass-solid': (value, { modifier }) => ({ '--glass-solid': mix(value, modifier) }),
      },
      // 수식어는 직접 섞는다: type 'color' 면 v4 호환층이 값을 미리 (잘못) 섞어 버린다
      { values: colors, type: 'any', modifiers: 'any' },
    )
  },
}

export default plugin
