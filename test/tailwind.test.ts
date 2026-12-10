// @vitest-environment node
import { describe, expect, it } from 'vitest'
// @ts-expect-error 타입 없는 빌드 도구
import { compileV3, compileV4 } from '../scripts/tailwind.mjs'
import plugin from '../src/tailwind/plugin'

const SRC = decodeURIComponent(new URL('../src', import.meta.url).pathname)
const CLASSES = [
  'tobi-glass',
  'tobi-press',
  'glass-depth-32',
  'glass-depth-[37]',
  'glass-ior-1.5',
  'glass-ior-[1.6]',
  'glass-blur-2',
  'glass-saturate-140',
  'glass-specular-[0.4]',
  'glass-tint-white/10',
  'glass-tint-sky-500',
  'glass-tint-[#fff3]',
  'glass-profile-lip',
  'glass-frost',
  'hover:glass-depth-40',
]

/** 클래스 이름 → 그 규칙의 선언 (단순 파서: 테스트용) */
function rule(css: string, selector: string): string {
  const at = css.indexOf(`${selector} {`)
  if (at < 0) return ''
  return css.slice(at, css.indexOf('}', at))
}

const expectations = (css: string, v3 = false) => {
  expect(rule(css, '.tobi-glass')).toContain('--tobiglass-class')
  expect(rule(css, '.glass-depth-32')).toMatch(/--glass-depth: ?32/)
  expect(rule(css, '.glass-depth-\\[37\\]')).toMatch(/--glass-depth: ?37/)
  expect(rule(css, '.glass-ior-1\\.5')).toMatch(/--glass-ior: ?1\.5/)
  expect(rule(css, '.glass-ior-\\[1\\.6\\]')).toMatch(/--glass-ior: ?1\.6/)
  expect(rule(css, '.glass-saturate-140')).toMatch(/--glass-saturate: ?140%/)
  expect(rule(css, '.glass-tint-white\\/10')).toMatch(/--glass-tint: ?color-mix\(in (oklab|srgb), [^)]+(10%|calc\(10 \* 1%\))/)
  expect(rule(css, '.glass-tint-\\[\\#fff3\\]')).toMatch(/--glass-tint: ?#fff3/)
  expect(rule(css, '.glass-profile-lip')).toMatch(/--glass-profile: ?lip/)
  expect(rule(css, '.glass-frost')).toMatch(/--glass-mode: ?frost/)
  if (!v3) expect(css).toMatch(/\.hover\\:glass-depth-40:hover\s*{\s*--glass-depth: ?40/)
}

describe('Tailwind', () => {
  it('v4: @import "tobiglass/tailwind.css"', async () => {
    const css = await compileV4('@import "tailwindcss";\n@import "tobiglass/tailwind.css";', CLASSES, { from: SRC })
    expectations(css)
  })

  it('v4: @plugin "tobiglass/tailwind"', async () => {
    const css = await compileV4('@import "tailwindcss";\n@plugin "tobiglass/tailwind";', CLASSES, { from: SRC })
    expectations(css)
  })

  it('v3: plugins: [tobiglass]', async () => {
    const css = await compileV3(`<div class="${CLASSES.join(' ')}">`, plugin)
    expectations(css, true)
  })

  it('both ways make the same utilities', async () => {
    const names = (css: string) =>
      [...css.matchAll(/^\s*\.((?:tobi|glass)[^\s{]*)\s*{/gm)].map((m) => m[1]).sort()
    const a = await compileV4('@import "tailwindcss/utilities.css";\n@import "tobiglass/tailwind.css";', CLASSES, { from: SRC })
    const b = await compileV4('@import "tailwindcss/utilities.css";\n@plugin "tobiglass/tailwind";', CLASSES, { from: SRC })
    expect(names(b)).toEqual(names(a))
  })
})
