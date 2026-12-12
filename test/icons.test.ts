// @vitest-environment node
import { describe, expect, it } from 'vitest'
import * as all from '../src/icons/index'
import { ArrowRight, Check, Crab, LUCIDE_ALIASES, WindowSunk, findIcon, iconInner, iconSvg, registerIcons } from '../src/icons/index'
import { iconCatalog } from '../scripts/icons.mjs'

const icons = Object.entries(all).filter(([, v]) => Array.isArray(v)) as [string, readonly [string, string]][]

describe('icons', () => {
  it('has every Lucide icon, with valid names and bodies', () => {
    expect(icons.length).toBeGreaterThan(2000)
    for (const [id, [name, body]] of icons) {
      expect(name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      expect(id.toLowerCase()).toBe(name.replace(/-/g, ''))
      expect(body).toMatch(/^(<(path|circle|ellipse|rect|line|polyline|polygon)( [a-z0-9]+="[^"<]*")+\/>)+$/)
    }
  })

  it('has the tobiglass originals beside Lucide: tagged, exported, no name taken twice', () => {
    const catalog = iconCatalog()
    const own = catalog.icons.filter((i) => i.set === 'tobiglass')
    expect(own.length).toBeGreaterThanOrEqual(25)
    expect(new Set(catalog.icons.map((i) => i.name)).size).toBe(catalog.icons.length)
    const exported = all as unknown as Record<string, unknown>
    for (const icon of own) {
      expect(icon.tags.length).toBeGreaterThanOrEqual(3)
      expect(exported[icon.id]).toEqual([icon.name, icon.body])
      expect(LUCIDE_ALIASES[icon.name]).toBeUndefined()
    }
    expect(Crab[0]).toBe('crab')
    expect(iconSvg(WindowSunk, { label: 'Page not found' })).toContain('role="img"')
  })

  it('draws in the tobiglass style', () => {
    const svg = iconSvg(ArrowRight)
    expect(svg).toContain('stroke-width="1.75"')
    expect(svg).toContain('aria-hidden="true"')
    expect(svg).toContain('viewBox="0 0 24 24"')
    expect(iconSvg(ArrowRight, { size: 48, absoluteStrokeWidth: true })).toContain('stroke-width="0.875"')
    expect(iconInner(Check, { variant: 'duo' })).toMatch(/^<g opacity="\.22" stroke-width="4\.5">.+<\/g>.+$/)
  })

  it('escapes the label and class', () => {
    const svg = iconSvg(Check, { label: 'a "b" <c>', class: 'x"y' })
    expect(svg).toContain('aria-label="a &quot;b&quot; &lt;c>"')
    expect(svg).toContain('role="img"')
    expect(svg).not.toContain('aria-hidden')
    expect(svg).toContain('class="tobi-icon tobi-icon-check x&quot;y"')
  })

  it('finds registered icons by name and by old name, without a DOM', () => {
    expect(typeof document).toBe('undefined')
    const target = Object.entries(LUCIDE_ALIASES)[0]
    expect(target).toBeDefined()
    registerIcons(Object.fromEntries(icons), LUCIDE_ALIASES)
    expect(findIcon('arrow-right')).toBe(ArrowRight)
    expect(findIcon(target![0])?.[0]).toBe(target![1])
    expect(findIcon('no-such-icon')).toBeUndefined()
  })
})
