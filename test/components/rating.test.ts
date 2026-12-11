// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Rating } from '../../src/react/rating'
import { attrsOf, body, count, failOnReactWarnings, page } from './helpers'

failOnReactWarnings()

/** 별(data-slot="rating-item")마다 인라인 --rating-fill 값 */
const fills = (html: string): string[] => (html.match(/<[a-z]+[^>]*data-tobi="rating-star"[^>]*>/g) ?? []).map((tag) => tag.match(/--rating-fill:\s*([\d.]+)/)?.[1] ?? '?')
/** role="radio"인 여는 태그들 */
const radios = (html: string): string[] => html.match(/<[a-z]+[^>]*role="radio"[^>]*>/g) ?? []

describe('Rating', () => {
  it('is a named radio group with one radio per star', () => {
    const html = body(h(Rating, { 'aria-label': 'Score', defaultValue: 3 }))
    const root = attrsOf(html, 'data-tobi="rating"')
    expect(root.role).toBe('radiogroup')
    expect(root['aria-label']).toBe('Score')
    expect(count(html, 'data-tobi="rating-star"')).toBe(5)
    expect(radios(html)).toHaveLength(5)
    for (const name of ['1 star', '2 stars', '3 stars', '4 stars', '5 stars']) expect(html).toContain(`aria-label="${name}"`)
  })

  it('checks the radio of the score and fills the stars up to it', () => {
    const html = body(h(Rating, { 'aria-label': 'Score', defaultValue: 3 }))
    expect(attrsOf(html, 'aria-label="3 stars"')['aria-checked']).toBe('true')
    expect(attrsOf(html, 'aria-label="4 stars"')['aria-checked']).toBe('false')
    expect(count(html, 'aria-checked="true"')).toBe(1)
    expect(fills(html)).toEqual(['1', '1', '1', '0', '0'])
  })

  it('submits through hidden native radios under its name', () => {
    const html = body(h(Rating, { 'aria-label': 'Score', name: 'score', defaultValue: 4 }))
    expect(count(html, 'type="radio"')).toBe(5)
    expect(count(html, 'name="score"')).toBe(5)
    expect(html).toMatch(/<input[^>]*value="4"[^>]*checked=""|<input[^>]*checked=""[^>]*value="4"/)
  })

  it('splits each star in two with step 0.5, on a larger star', () => {
    const html = body(h(Rating, { 'aria-label': 'Score', step: 0.5, defaultValue: 2.5 }))
    expect(count(html, 'role="radio"')).toBe(10)
    expect(html).toContain('aria-label="2.5 stars"')
    expect(attrsOf(html, 'data-tobi="rating"')['data-step']).toBe('part')
    expect(fills(html)).toEqual(['1', '1', '0.5', '0', '0'])
    expect(attrsOf(body(h(Rating, { 'aria-label': 'S' })), 'data-tobi="rating"')).not.toHaveProperty('data-step')
  })

  it('shows a read-only score as one image named by the score, with its radios hidden', () => {
    const html = body(h(Rating, { readOnly: true, value: 4.2 }))
    const root = attrsOf(html, 'data-tobi="rating"')
    expect(root.role).toBe('img')
    expect(root['aria-label']).toBe('Rated 4.2 out of 5')
    expect(root).toHaveProperty('data-readonly')
    expect(fills(html)).toEqual(['1', '1', '1', '1', '0.2'])
    expect(attrsOf(html, 'data-tobi="rating-star"')).toHaveProperty('inert')
    expect(radios(html)).toHaveLength(5)
    for (const radio of radios(html)) expect(radio).toContain('aria-hidden="true"')
  })

  it('takes your own value label', () => {
    const html = body(h(Rating, { 'aria-label': 'Difficulty', max: 3, getValueLabel: (v: number, m: number) => `${v} of ${m}` }))
    expect(count(html, 'role="radio"')).toBe(3)
    expect(html).toContain('aria-label="2 of 3"')
  })

  it('hides the star drawings from screen readers', () => {
    const html = body(h(Rating, { 'aria-label': 'Score' }))
    expect(attrsOf(html, 'data-tobi="rating-empty"')['aria-hidden']).toBe('true')
    expect(attrsOf(html, 'data-tobi="rating-fill"')['aria-hidden']).toBe('true')
  })

  it('puts its stylesheet in the head once, mirrored for right to left, with reduced motion and forced colours', () => {
    const html = page(h(Rating, { 'aria-label': 'a' }), h(Rating, { 'aria-label': 'b' }))
    const head = html.slice(0, html.indexOf('</head>'))
    const names = [...head.matchAll(/data-href="([^"]*)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(names.filter((n) => n === 'tobiglass-rating')).toHaveLength(1)
    expect(head).toMatch(/:dir\(rtl\)[^{]*\[data-tobi=rating-fill\]\{clip-path:inset\(0 0 0 /)
    expect(head).toMatch(/--rating-size,44px/)
    expect(head).toMatch(/prefers-reduced-motion:reduce\)\{\[data-tobi=rating-fill\]\{transition:none/)
    expect(head).toMatch(/forced-colors:active\)\{[^}]*stroke:CanvasText/)
  })
})
