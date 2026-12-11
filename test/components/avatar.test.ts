// @vitest-environment node
import { createElement as h } from 'react'
import { describe, expect, it } from 'vitest'

import { Avatar, AvatarFallback, AvatarImage } from '../../src/react/avatar'
import { attrsOf, body, failOnReactWarnings, tagOf } from './helpers'

failOnReactWarnings()

describe('Avatar', () => {
  it('renders a real image with its alt text and the fallback on the server', () => {
    const html = body(h(Avatar, null, h(AvatarImage, { src: '/ada.png', alt: 'Ada Lovelace' }), h(AvatarFallback, null, 'AL')))
    expect(tagOf(html, 'data-tobi="avatar"')).toBe('span')
    expect(html).toMatch(/<img[^>]*alt="Ada Lovelace"/)
    expect(html).toMatch(/<img[^>]*src="\/ada.png"/)
    expect(html).toContain('>AL<')
  })

  it('marks size and shape, md and circle by default', () => {
    const a = attrsOf(body(h(Avatar, null, h(AvatarFallback, null, 'A'))), 'data-tobi="avatar"')
    expect(a['data-size']).toBe('md')
    expect(a['data-shape']).toBe('circle')
    const b = attrsOf(body(h(Avatar, { size: 'xl', shape: 'square' }, h(AvatarFallback, null, 'A'))), 'data-tobi="avatar"')
    expect(b['data-size']).toBe('xl')
    expect(b['data-shape']).toBe('square')
  })

  it('takes a pixel size as a CSS variable', () => {
    expect(attrsOf(body(h(Avatar, { size: 56 }, h(AvatarFallback, null, 'A'))), 'data-tobi="avatar"').style).toContain('--avatar-size:56px')
  })
})
