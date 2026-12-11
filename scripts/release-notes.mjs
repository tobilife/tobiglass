// CHANGELOG.md에서 한 버전의 절을 꺼내 릴리스 노트로 쓴다: node scripts/release-notes.mjs 0.3.0
// 절이 없거나 비어 있으면 실패한다 (CHANGELOG 없이 릴리스하지 않는다)
import { readFileSync } from 'node:fs'

const version = process.argv[2]
if (!version) {
  console.error('usage: node scripts/release-notes.mjs <version>')
  process.exit(2)
}
const lines = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8').split('\n')
const start = lines.findIndex((line) => line.trim() === `## ${version}`)
if (start < 0) {
  console.error(`CHANGELOG.md has no "## ${version}" section.`)
  process.exit(1)
}
let end = lines.findIndex((line, i) => i > start && /^## /.test(line))
if (end < 0) end = lines.length
const body = lines.slice(start + 1, end).join('\n').trim()
if (!body) {
  console.error(`The "## ${version}" section in CHANGELOG.md is empty.`)
  process.exit(1)
}
process.stdout.write(`${body}\n`)
