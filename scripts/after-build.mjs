// tsup 빌드 뒤처리: Tailwind v4 CSS 복사, React 진입점 맨 앞에 "use client" 넣기.
// esbuild는 번들하면서 모듈 맨 앞의 지시문을 지운다. 그래서 빌드가 끝난 파일에 다시 넣는다.
import { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

const dist = new URL('../dist/', import.meta.url)
copyFileSync(new URL('../src/tailwind/tailwind.css', import.meta.url), new URL('tailwind.css', dist))

const DIRECTIVE = '"use client";\n'
const entries = ['react.js']
const nested = new URL('react/', dist)
if (existsSync(nested)) for (const f of readdirSync(nested)) if (f.endsWith('.js')) entries.push(`react/${f}`)

for (const entry of entries) {
  const file = new URL(entry, dist)
  if (!existsSync(file)) continue
  const code = readFileSync(file, 'utf8')
  if (/^\s*["']use client["']/.test(code)) continue
  writeFileSync(file, DIRECTIVE + code)
}
