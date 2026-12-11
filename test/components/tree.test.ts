// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Tree, TreeGroup, TreeItem, TreeItemLabel } from '../../src/react/tree'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

const leaf = (value: string, text = value) => h(TreeItem, { key: value, value }, h(TreeItemLabel, null, text))
const branch = (value: string, ...items: ReturnType<typeof leaf>[]) => h(TreeItem, { key: value, value }, h(TreeItemLabel, null, value), h(TreeGroup, null, ...items))

const files = (props: Record<string, unknown> = {}) =>
  h(Tree, { 'aria-label': 'Files', defaultExpanded: ['src'], ...props } as never, branch('src', leaf('index.ts'), branch('lib', leaf('a.ts'))), branch('docs', leaf('guide.md')), leaf('README.md'))

/** role="treeitem"인 여는 태그들, 문서 순서대로 */
const items = (html: string): string[] => html.match(/<[a-z]+[^>]*role="treeitem"[^>]*>/g) ?? []
const attr = (tag: string, name: string): string | undefined => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]

describe('Tree', () => {
  it('is a named tree of tree items', () => {
    const html = body(files())
    const root = attrsOf(html, 'data-tobi="tree"')
    expect(root.role).toBe('tree')
    expect(root['aria-label']).toBe('Files')
    // src, index.ts, lib (접힘: a.ts 없음), docs (접힘: guide.md 없음), README.md
    expect(items(html)).toHaveLength(5)
    expect(html).not.toContain('>a.ts<')
    expect(html).not.toContain('>guide.md<')
  })

  it('gives each item its level and branches their expanded state, leaves none', () => {
    const [src, index, lib, docs, readme] = items(body(files()))
    expect([src, index, lib, docs, readme].map((t) => attr(t!, 'aria-level'))).toEqual(['1', '2', '2', '1', '1'])
    expect(attr(src!, 'aria-expanded')).toBe('true')
    expect(attr(lib!, 'aria-expanded')).toBe('false')
    expect(attr(docs!, 'aria-expanded')).toBe('false')
    expect(attr(index!, 'aria-expanded')).toBeUndefined()
    expect(attr(readme!, 'aria-expanded')).toBeUndefined()
    // 깊이는 CSS 변수로도 간다: 글 시작 쪽 들여쓰기
    expect(src).toMatch(/--tree-level:\s*1/)
    expect(index).toMatch(/--tree-level:\s*2/)
  })

  it('names each item by its label and renders the expanded branch as a group', () => {
    const html = body(files())
    const [src] = items(html)
    const label = attrsOf(html, `id="${attr(src!, 'aria-labelledby')}"`)
    expect(label['data-slot']).toBe('tree-label')
    expect(count(html, 'role="group"')).toBe(1)
  })

  it('selects one item at a time by default, and marks the selected row', () => {
    const html = body(files({ defaultValue: 'README.md' }))
    const all = items(html)
    expect(all.map((t) => attr(t, 'aria-selected'))).toEqual(['false', 'false', 'false', 'false', 'true'])
    // 줄(글)도 고른 표시를 받는다: 줄마다 바탕을 칠한다
    const labels = html.match(/<[a-z]+[^>]*data-slot="tree-label"[^>]*>/g) ?? []
    expect(labels.map((t) => / data-selected=""/.test(t))).toEqual([false, false, false, false, true])
    expect(attrsOf(body(files({ mode: 'multiple' })), 'data-tobi="tree"')['aria-multiselectable']).toBe('true')
  })

  it('keeps one tab stop', () => {
    expect(items(body(files())).filter((t) => attr(t, 'tabindex') === '0')).toHaveLength(1)
  })

  it('puts a hidden chevron before every label, marked as a branch only on branches', () => {
    const html = body(files())
    const chevrons = html.match(/<[a-z]+[^>]*data-tobi="tree-chevron"[^>]*>/g) ?? []
    expect(chevrons).toHaveLength(5)
    for (const c of chevrons) expect(attr(c, 'aria-hidden')).toBe('true')
    expect(chevrons.map((c) => / data-branch=""/.test(c))).toEqual([true, false, true, true, false])
    expect(chevrons.map((c) => / data-expanded=""/.test(c))).toEqual([true, false, false, false, false])
  })

  it('draws a data tree with the same rows', () => {
    const data = [{ value: 'a', label: 'Alpha', children: [{ value: 'b', label: 'Beta' }] }, { value: 'c', label: 'Gamma' }]
    const html = body(h(Tree, { 'aria-label': 'Data', defaultExpanded: ['a'], items: data } as never))
    expect(items(html)).toHaveLength(3)
    expect(count(html, 'data-tobi="tree-chevron"')).toBe(3)
    expect(html).toContain('Beta')
  })

  it('puts its stylesheet in the head once: indentation, mirrored chevron, reduced motion and forced colours', () => {
    const html = page(files(), files({ 'aria-label': 'Other' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-tree')).toHaveLength(1)
    expect(head).toMatch(/padding-inline:calc\(\(var\(--tree-level,1\) - 1\)\*var\(--tree-indent,20px\)/)
    expect(head).toContain('min-height:44px')
    expect(head).toMatch(/\[data-tobi=tree-chevron\]:dir\(rtl\)\{scale:-1 1\}/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*\[data-tobi=tree-chevron\][^{]*\{transition:none/)
    expect(head).toMatch(/forced-colors:active\)\{[^}]*\[data-selected\]\{background:Highlight/)
  })
})
