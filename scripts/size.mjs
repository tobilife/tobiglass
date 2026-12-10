// 번들 크기 예산: 넘으면 실패한다.
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const BUDGET = 14 * 1024
const file = new URL('../dist/tobiglass.global.js', import.meta.url)
const size = gzipSync(readFileSync(file)).length
console.log(`tobiglass.global.js  ${(size / 1024).toFixed(2)} kB gzip  (budget ${(BUDGET / 1024).toFixed(0)} kB)`)
if (size > BUDGET) {
  console.error('Bundle is over budget.')
  process.exit(1)
}
