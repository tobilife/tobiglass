import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, it } from 'node:test'

import { COMPONENTS, sdkModules } from '../scripts/components.mjs'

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
    for (const entry of ['index.js', 'auto.js', 'elements.js', 'tailwind.js', 'icons.js', 'tobiglass.global.js', 'tobiglass.controls.global.js']) {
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
    // 컴포넌트 → 불러와도 되는 UI SDK 모듈 (scripts/components.mjs의 sdk). 없으면 UI SDK를 쓰지 않는다
    for (const c of COMPONENTS) {
      const code = readFileSync(new URL(`react/${c.name}.js`, dist), 'utf8')
      assert.match(code, /^"use client";/, c.name)
      const sdk = new Set([...code.matchAll(/from ['"](@ui-sdk\/[^'"]+)['"]/g)].map((m) => m[1]))
      assert.deepEqual([...sdk].sort(), sdkModules(c).map((m) => `@ui-sdk/react/${m}`).sort(), c.name)
    }
  })

  it('every component in scripts/components.mjs has a package export, and no export is left over', () => {
    const names = Object.keys(pkg.exports).filter((key) => key.startsWith('./react/')).map((key) => key.slice('./react/'.length))
    assert.deepEqual(names, COMPONENTS.map((c) => c.name))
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
    for (const tag of ['tobi-switch', 'tobi-checkbox', 'tobi-slider', 'tobi-segmented', 'tobi-dialog', 'tobi-toaster', 'tobi-radio-group', 'tobi-radio', 'tobi-listbox', 'tobi-disclosure']) assert.ok(types.includes(`'${tag}'`), tag)
  })

  it('the global bundle defines the core elements only; the late controls come from their own file', () => {
    const global = readFileSync(new URL('tobiglass.global.js', dist), 'utf8')
    const controls = readFileSync(new URL('tobiglass.controls.global.js', dist), 'utf8')
    assert.ok(global.includes('tobiglass.controls.global.js'), 'the loader names the controls file')
    for (const tag of ['tobi-radio-group', 'tobi-listbox', 'tobi-disclosure']) assert.ok(controls.includes(tag), `${tag} is in the controls file`)
    // 컨트롤의 겉모습은 전역 번들에 없다 (태그 이름은 로더의 목록에 있다)
    for (const marker of ['--listbox-max-height', 'aria-orientation=horizontal]){display:flex']) {
      assert.ok(!global.includes(marker), `${marker} leaked into the global bundle`)
      assert.ok(controls.includes(marker), `${marker} is in the controls file`)
    }
    assert.doesNotMatch(controls, /feDisplacementMap/, 'the controls file reuses the glass engine of the global bundle')
  })

  it('the module entries define their elements in the entry file itself, not in a shared chunk', () => {
    // 청크는 package.json의 sideEffects에 없다: 정의가 청크에 있으면 번들러가 `import 'tobiglass/elements'`에서 버릴 수 있다
    // define("tobi-listbox", TobiListbox) 꼴의 부름 (빌드가 함수 이름을 바꿔도 맞는다)
    const defines = (file, tag) => new RegExp(`\\(["']${tag}["']\\s*,`).test(readFileSync(new URL(file, dist), 'utf8'))
    for (const tag of ['tobi-radio-group', 'tobi-radio', 'tobi-listbox', 'tobi-disclosure']) assert.ok(defines('elements.js', tag), `elements.js defines ${tag}`)
    for (const [file, tags] of [
      ['elements/radio-group.js', ['tobi-radio-group', 'tobi-radio']],
      ['elements/listbox.js', ['tobi-listbox']],
      ['elements/disclosure.js', ['tobi-disclosure']],
    ])
      for (const tag of tags) assert.ok(defines(file, tag), `${file} defines ${tag}`)
    for (const file of ['elements.js', 'elements/radio-group.js', 'elements/listbox.js', 'elements/disclosure.js'])
      assert.ok(pkg.sideEffects.some((pattern) => new RegExp(`^${pattern.replace(/[.]/g, '\\.').replace(/\*/g, '[^/]*')}$`).test(`./dist/${file}`)), `${file} is marked as having side effects`)
  })
})
