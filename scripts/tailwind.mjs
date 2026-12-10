// Tailwind 로 CSS 를 만드는 도구 (테스트와 사이트가 같이 쓴다). v4 는 compile API, v3 는 postcss 로 돌린다.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const require = createRequire(import.meta.url)
const V4 = path.dirname(require.resolve('tailwindcss/package.json'))

/**
 * Tailwind v4 로 컴파일한다. `tobiglass/tailwind.css` 와 `tobiglass/tailwind` 는 `from` 폴더
 * (기본 dist/) 에서 가져온다. 클래스 후보는 직접 넘긴다 (파일 스캔 없음).
 */
export async function compileV4(css, candidates, { from = path.join(ROOT, 'dist') } = {}) {
  const { compile } = await import(pathToFileURL(path.join(V4, 'dist/lib.mjs')).href)
  const compiler = await compile(css, {
    base: ROOT,
    async loadStylesheet(id) {
      let file
      if (id === 'tailwindcss') file = path.join(V4, 'index.css')
      else if (id.startsWith('tailwindcss/')) file = path.join(V4, id.slice('tailwindcss/'.length))
      else if (id === 'tobiglass/tailwind.css') file = path.join(from, from.endsWith('src') ? 'tailwind/tailwind.css' : 'tailwind.css')
      else throw new Error(`unknown stylesheet ${id}`)
      return { path: file, base: path.dirname(file), content: readFileSync(file, 'utf8') }
    },
    async loadModule(id) {
      if (id !== 'tobiglass/tailwind') throw new Error(`unknown module ${id}`)
      const file = path.join(from, from.endsWith('src') ? 'tailwind/plugin.ts' : 'tailwind.js')
      const module = (await import(pathToFileURL(file).href)).default
      return { path: file, base: path.dirname(file), module }
    },
  })
  return compiler.build(candidates)
}

/** Tailwind v3 (devDependency `tailwindcss3`) 로 플러그인을 돌린다. */
export async function compileV3(html, plugin) {
  const postcss = require('postcss')
  const tailwind = require('tailwindcss3')
  const result = await postcss([
    tailwind({ content: [{ raw: html, extension: 'html' }], plugins: [plugin], corePlugins: { preflight: false } }),
  ]).process('@tailwind utilities;', { from: undefined })
  return result.css
}
