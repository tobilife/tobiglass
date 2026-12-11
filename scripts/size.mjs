// 번들 크기 예산: 넘으면 실패한다.
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const dist = new URL('../dist/', import.meta.url)
const kb = (n) => `${(n / 1024).toFixed(2)} kB`
let over = false

// 0.2.0: checkbox, dialog, toast 가 들어오며 14 → 18 kB 로 올렸다
// 아홉 조각 맵, 일괄 그리기, BMP 인코더가 들어오며 18 → 20 → 22 kB 로 올렸다 (메인테이너 승인: "19kb든 25kb든 예산에 막히지마", 속도가 먼저)
const GLOBAL = 22 * 1024
const global = gzipSync(readFileSync(new URL('tobiglass.global.js', dist))).length
console.log(`tobiglass.global.js        ${kb(global)} gzip  (budget ${kb(GLOBAL)})`)
if (global > GLOBAL) over = true

// Safari·Firefox용 WebGL 경로: 전역 번들이 필요할 때만 붙이는 파일 (코어에는 들어가지 않는다)
const WEBGL = 14 * 1024
const webgl = gzipSync(readFileSync(new URL('tobiglass.webgl.global.js', dist))).length
console.log(`tobiglass.webgl.global.js  ${kb(webgl)} gzip  (budget ${kb(WEBGL)})`)
if (webgl > WEBGL) over = true
if (/uCurve/.test(readFileSync(new URL('tobiglass.global.js', dist), 'utf8'))) {
  console.error('The WebGL path leaked into tobiglass.global.js.')
  over = true
}

// React 컴포넌트 하나가 더하는 몫: 진입 파일과, 그것만 끌어오는 청크.
// 코어(tobiglass 진입점이 이미 싣는 유리·스프링 청크)와 React, UI SDK는 빼고 센다. 줄이지 않은(minify 전) 파일의 gzip이다.
const COMPONENT = 3 * 1024
// 날짜 고르기는 칸(우물), 유리 단추, 유리 달력을 한꺼번에 싣는다: 달력 칸 스타일을 빼서 맞추느니 예산을 조금 넓힌다 (메인테이너: 예산보다 품질)
const WIDER = { 'date-picker': 3.5 * 1024 }
const imports = (file) => [...readFileSync(new URL(file, dist), 'utf8').matchAll(/(?:from|import)\s*['"](\.{1,2}\/[^'"]+)['"]/g)].map((m) => new URL(m[1], new URL(file, dist)).href.slice(dist.href.length))
const reach = (entry) => {
  const seen = new Set()
  const walk = (file) => {
    if (seen.has(file)) return
    seen.add(file)
    for (const next of imports(file)) walk(next)
  }
  walk(entry)
  return seen
}
const core = reach('index.js')
for (const name of ['switch', 'slider', 'checkbox', 'segmented-control', 'button', 'toggle', 'badge', 'card', 'field', 'input', 'textarea', 'radio-group', 'accordion', 'dialog', 'drawer', 'toast', 'select', 'tag-input', 'stepper', 'kbd', 'menu', 'popover', 'progress', 'tabs', 'tooltip', 'combobox', 'date-picker', 'carousel']) {
  const own = [...reach(`react/${name}.js`)].filter((file) => !core.has(file))
  const size = gzipSync(own.map((file) => readFileSync(new URL(file, dist), 'utf8')).join('\n')).length
  const budget = WIDER[name] ?? COMPONENT
  console.log(`tobiglass/react/${name.padEnd(18)} ${kb(size)} gzip  (budget ${kb(budget)}; without the core, React and UI SDK)`)
  if (size > budget) over = true
}

if (over) {
  console.error('A bundle is over budget.')
  process.exit(1)
}
