// @vitest-environment node
import { describe, expect, it } from 'vitest'
// @ts-expect-error 타입 없는 스킬 스크립트
import { REQUIRED_TOKENS, deal, draw, loadThemes, parseTheme, scaffold, validateTheme } from '../skills/tobiglass-design/scripts/theme.mjs'
// @ts-expect-error 타입 없는 노드 도우미
import { bytes, example, hasPicture, lint as runLint, templateIds, themeFiles, themeIndex, themeSource, writeTemp } from './helpers/design-skill.mjs'

type Theme = { examples: string[]; slug: string; genre: string; scheme: string; tokens: Record<string, string>; css: string; scene: string }
type Result = { level: string; id: string; message: string }

const lint = (file: string): Result[] => runLint(file)

describe('design skill: themes', () => {
  const files: string[] = themeFiles()

  it('ships at least one theme and an index that lists every theme', () => {
    expect(files.length).toBeGreaterThan(0)
    const index = themeIndex() as { slug: string }[]
    expect(index.map((t) => t.slug).sort()).toEqual(files.map((f) => f.replace(/\.md$/, '')).sort())
  })

  it.each(files)('%s is valid, has a picture and every required token', (file: string) => {
    const source: string = themeSource(file)
    const theme = parseTheme(source, file) as Theme
    expect(validateTheme(theme, bytes(source))).toEqual([])
    expect(`${theme.slug}.md`).toBe(file)
    for (const token of REQUIRED_TOKENS as string[]) expect(theme.tokens[token], token).toBeTruthy()
    expect(hasPicture(theme.slug)).toBe(true)
    const ids: string[] = templateIds()
    for (const id of theme.examples) expect(ids, `example template ${id}`).toContain(id)
  })

  it('rejects a theme that breaks the contract', () => {
    const good: string = themeSource('lagoon.md')
    const bad = good.replace(/--accent: light-dark\([^;]+\);/, '--accent: #ff0000;').replace('<svg ', '<svg onload="x()" ')
    const problems = validateTheme(parseTheme(bad, 'lagoon.md'), bytes(bad)) as string[]
    expect(problems.join('\n')).toMatch(/--accent/)
    expect(problems.length).toBeGreaterThanOrEqual(2)
  })
})

describe('design skill: deal and draw', () => {
  const themes = loadThemes() as Theme[]

  it('deals distinct themes, the same for the same seed', () => {
    const a = deal(themes, { prompt: 'a meditation app', seed: 'x1' }) as { themes: Theme[] }
    const b = deal(themes, { prompt: 'a meditation app', seed: 'x1' }) as { themes: Theme[] }
    expect(a.themes.map((t) => t.slug)).toEqual(b.themes.map((t) => t.slug))
    expect(new Set(a.themes.map((t) => t.slug)).size).toBe(a.themes.length)
    expect(a.themes.length).toBe(Math.min(3, themes.length))
  })

  it('leads with the asked genre, keeps the deal varied, and skips recent themes', () => {
    const genre = themes[0]!.genre
    const dealt = deal(themes, { genre, seed: 'g' }) as { themes: Theme[] }
    expect(dealt.themes[0]!.genre).toBe(genre)
    const recent = dealt.themes.map((t) => t.slug)
    const next = deal(themes, { genre, seed: 'g', recent }) as { themes: Theme[] }
    if (themes.length >= 6) expect(next.themes.some((t) => recent.includes(t.slug))).toBe(false)
  })

  it('draws a whole plan and avoids the last shape', () => {
    const first = draw({ seed: 's1', material: 'product', job: 'sign up' }) as Record<string, unknown>
    for (const key of ['shape', 'hero', 'nav', 'footer', 'glass', 'leaveOut']) expect(first[key], key).toBeTruthy()
    expect(first.leaveOut).toHaveLength(2)
    const next = draw({ seed: 's1', material: 'product', job: 'sign up', recent: [{ shape: first.shape }] }) as Record<string, unknown>
    expect(next.shape).not.toBe(first.shape)
  })

  it('scaffolds tokens and a base that already passes the floor', () => {
    const files = scaffold(themes.find((t) => t.slug === 'lagoon')) as Record<string, string>
    expect(files['tokens.css']).toMatch(/--accent: light-dark\(/)
    expect(files['base.css']).toMatch(/overflow-x:clip/)
    expect(files['base.css']).toMatch(/:focus-visible/)
    expect(files['base.css']).toMatch(/prefers-reduced-motion/)
    expect(files['base.css']).not.toMatch(/prefers-color-scheme|transition:\s*all|100vw/)
  })
})

describe('design skill: lint', () => {
  it('passes the example page built with the skill', () => {
    const results = lint(example('tidal'))
    expect(results.filter((r: Result) => r.level === 'FAIL' || r.level === 'REFLEX')).toEqual([])
  })

  it('fails a page that falls into the defaults, and honours waivers', () => {
    const page = (stamp: string) => `<!doctype html><html><head><style>${stamp}
:root{--bg:#fff}
body{color:#222;transition:all .2s;width:100vw;font-family:Arial}
.hero h1{background:linear-gradient(90deg,#7c3aed,#3b82f6);background-clip:text}
</style></head><body><div data-glass><h1>Unlock seamless growth</h1><p>Trusted by 10k+ teams, 99% uptime, 3x faster.</p></div></body></html>`
    const bad: string = writeTemp('bad.html', page(''))
    const ids = new Set(lint(bad).filter((r: Result) => r.level === 'FAIL').map((r: Result) => r.id))
    for (const id of ['stamp', 'tokens', 'themes', 'scene', 'motion', 'overflow', 'focus', 'gradient', 'voice']) expect(ids, id).toContain(id)
    const reflex = lint(bad).filter((r: Result) => r.level === 'REFLEX').map((r: Result) => r.id)
    expect(reflex).toEqual(expect.arrayContaining(['figures', 'gradient-text']))

    const waived: string = writeTemp('waived.html', page('/* tobiglass-design · theme lagoon · shape x · signature y\nwaive figures: numbers from the brief */'))
    const after = lint(waived)
    expect(after.some((r: Result) => r.id === 'stamp')).toBe(false)
    expect(after.some((r: Result) => r.id === 'figures')).toBe(false)
  })
})
