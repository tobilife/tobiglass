// package.json의 "./react/<이름>" exports를 scripts/components.mjs 목록과 맞춘다. 컴포넌트를 더한 뒤 한 번 돌린다.
// node scripts/exports.mjs          고쳐 쓴다
// node scripts/exports.mjs --check  다르면 실패한다 (e2e/dist.test.mjs도 같은 것을 본다)
import { readFileSync, writeFileSync } from 'node:fs'

import { COMPONENTS } from './components.mjs'

const file = new URL('../package.json', import.meta.url)
const text = readFileSync(file, 'utf8')
const pkg = JSON.parse(text)
const exports = {}
for (const [key, value] of Object.entries(pkg.exports)) {
  if (key.startsWith('./react/')) continue
  exports[key] = value
  // 컴포넌트 진입점은 "./react" 바로 뒤에 목록 순서대로
  if (key === './react') for (const { name } of COMPONENTS) exports[`./react/${name}`] = { types: `./dist/react/${name}.d.ts`, import: `./dist/react/${name}.js` }
}
const next = JSON.stringify({ ...pkg, exports }, null, 2) + '\n'
if (process.argv.includes('--check')) {
  if (next !== text) {
    console.error('package.json exports do not match scripts/components.mjs: run node scripts/exports.mjs')
    process.exit(1)
  }
} else writeFileSync(file, next)
