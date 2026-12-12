// 번들 크기 예산: 넘으면 실패한다.
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

import { COMPONENTS } from './components.mjs'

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

// 늦게 붙는 컨트롤(tobi-radio-group, tobi-listbox, tobi-disclosure …): 페이지에 그 태그가 있을 때만 전역 번들이 붙이는 파일.
// 처음 세 요소로 8 kB. 요소를 더하는 PR이 이유와 함께 올린다 (docs/roadmap.md의 progress, tabs, combobox)
const CONTROLS = 8 * 1024
const controls = gzipSync(readFileSync(new URL('tobiglass.controls.global.js', dist))).length
console.log(`tobiglass.controls.global.js ${kb(controls)} gzip  (budget ${kb(CONTROLS)})`)
if (controls > CONTROLS) over = true
// 컨트롤 파일은 전역 번들의 유리 엔진을 쓴다 (src/elements/from-global.ts): 굴절 맵 코드가 들어오면 두 벌이 된다
if (/feDisplacementMap/.test(readFileSync(new URL('tobiglass.controls.global.js', dist), 'utf8'))) {
  console.error('The glass engine leaked into tobiglass.controls.global.js.')
  over = true
}

// React 컴포넌트 하나가 더하는 몫: 진입 파일과, 그것만 끌어오는 청크.
// 코어(tobiglass 진입점이 이미 싣는 유리·스프링 청크)와 React, UI SDK는 빼고 센다. 줄이지 않은(minify 전) 파일의 gzip이다.
// 기본 3 kB. 넓힌 것은 scripts/components.mjs의 budget에 이유와 함께 적는다
const COMPONENT = 3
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
for (const { name, budget: limit = COMPONENT } of COMPONENTS) {
  const own = [...reach(`react/${name}.js`)].filter((file) => !core.has(file))
  const size = gzipSync(own.map((file) => readFileSync(new URL(file, dist), 'utf8')).join('\n')).length
  const budget = limit * 1024
  console.log(`tobiglass/react/${name.padEnd(18)} ${kb(size)} gzip  (budget ${kb(budget)}; without the core, React and UI SDK)`)
  if (size > budget) over = true
}

if (over) {
  console.error('A bundle is over budget.')
  process.exit(1)
}
