import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, it } from 'node:test'

// 빌드된 dist를 브라우저 없이 본다: React 진입점의 "use client", 서버 렌더링, 패키지 exports.
const dist = new URL('../dist/', import.meta.url)
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

const reactEntries = () => {
  const list = ['react.js']
  const nested = new URL('react/', dist)
  if (existsSync(nested)) for (const f of readdirSync(nested)) if (f.endsWith('.js')) list.push(`react/${f}`)
  return list
}

describe('built package', () => {
  it('every React entry starts with "use client"', () => {
    for (const entry of reactEntries()) {
      const head = readFileSync(new URL(entry, dist), 'utf8').slice(0, 40)
      assert.match(head, /^["']use client["'];?\n/, `${entry} must start with "use client"`)
    }
  })

  it('no other entry carries "use client"', () => {
    for (const entry of ['index.js', 'auto.js', 'elements.js', 'tailwind.js', 'icons.js', 'tobiglass.global.js']) {
      assert.doesNotMatch(readFileSync(new URL(entry, dist), 'utf8').slice(0, 40), /use client/, entry)
    }
  })

  it('every path in package.json exports exists', () => {
    for (const [name, target] of Object.entries(pkg.exports)) {
      const files = typeof target === 'string' ? [target] : Object.values(target)
      for (const file of files) assert.ok(existsSync(new URL(file, new URL('../', import.meta.url))), `${name}: ${file}`)
    }
  })

  it('the built React entry renders on the server', async () => {
    const { createElement } = await import('react')
    const { renderToString } = await import('react-dom/server')
    const { Glass } = await import(new URL('react.js', dist).href)
    assert.equal(renderToString(createElement(Glass, { as: 'button', press: true }, 'Save')), '<button>Save</button>')
  })

  it('each React component loads only its own UI SDK module', () => {
    const chunks = readdirSync(dist).filter((f) => f.startsWith('chunk-'))
    for (const chunk of chunks) assert.doesNotMatch(readFileSync(new URL(chunk, dist), 'utf8'), /@ui-sdk\//, `${chunk} must not import UI SDK`)
    // 컴포넌트 → 불러와도 되는 UI SDK 모듈 (배지와 카드는 동작이 없어 UI SDK를 쓰지 않는다)
    const modules = { switch: 'switch', slider: 'slider', checkbox: 'checkbox', 'segmented-control': 'segmented-control', button: 'button', toggle: 'toggle', badge: null, card: null, field: 'field', input: 'input', textarea: 'textarea', 'radio-group': 'radio', accordion: 'accordion', dialog: 'dialog', drawer: 'drawer', toast: 'toast', select: 'select', 'tag-input': 'token-input', stepper: null, kbd: null, menu: 'menu', popover: 'popover', progress: 'progress', tabs: 'tabs', tooltip: 'tooltip', combobox: 'combobox', 'date-picker': 'date-picker', carousel: 'carousel' }
    for (const [name, module] of Object.entries(modules)) {
      const code = readFileSync(new URL(`react/${name}.js`, dist), 'utf8')
      assert.match(code, /^"use client";/, name)
      const sdk = new Set([...code.matchAll(/from ['"](@ui-sdk\/[^'"]+)['"]/g)].map((m) => m[1]))
      assert.deepEqual([...sdk], module ? [`@ui-sdk/react/${module}`] : [], name)
    }
  })

  it('the built components render on the server', async () => {
    const { createElement } = await import('react')
    const { renderToString } = await import('react-dom/server')
    const { Switch } = await import(new URL('react/switch.js', dist).href)
    const html = renderToString(createElement(Switch, { defaultChecked: true, 'aria-label': 'Wi-Fi' }))
    assert.match(html, /role="switch"[^>]*aria-checked="true"/)
  })

  it('the JSX types entry declares the tags', () => {
    const types = readFileSync(new URL('elements-jsx.d.ts', dist), 'utf8')
    assert.match(types, /declare module 'react'/)
    for (const tag of ['tobi-switch', 'tobi-checkbox', 'tobi-slider', 'tobi-segmented', 'tobi-dialog', 'tobi-toaster']) assert.ok(types.includes(`'${tag}'`), tag)
  })
})
