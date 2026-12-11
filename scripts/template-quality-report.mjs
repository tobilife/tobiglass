// template-quality.json(e2e/templates.test.mjs 결과)을 줄여 GitHub 검사 주석으로 남긴다.
// 로그를 내려받지 않아도 API(check-runs/{id}/annotations)로 어느 템플릿이 무엇에 걸렸는지 읽을 수 있다.
// 사용: node scripts/template-quality-report.mjs [template-quality.json]
import { existsSync, readFileSync } from 'node:fs'

const file = process.argv[2] ?? 'template-quality.json'
if (!existsSync(file)) {
  console.log('no template quality results')
  process.exit(0)
}
const results = JSON.parse(readFileSync(file, 'utf8'))
const lines = []
const totals = {}
for (const [template, checks] of Object.entries(results)) {
  const names = Object.keys(checks)
  if (!names.length) continue
  for (const k of names) totals[k] = (totals[k] ?? 0) + 1
  lines.push(`${template} ${names.map((k) => `${k}(${checks[k].length}): ${checks[k].slice(0, 3).join(' | ')}`).join(' || ')}`)
}
const clean = Object.values(results).filter((c) => !Object.keys(c).length).length
const head = `${clean}/${Object.keys(results).length} templates pass every check. Failing per check: ${JSON.stringify(totals)}`
console.log(head)
// 전체 결과를 한 줄로도 남긴다: 작업 로그(API)에서 그대로 읽어 빚 목록과 감사 문서를 만든다
console.log('TEMPLATE_QUALITY_JSON ' + JSON.stringify(results))
// 주석 하나는 64 KB 까지, 한 단계에 notice 10 개까지
const escape = (s) => s.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A')
const chunks = [[head]]
let size = head.length
for (const line of lines) {
  const l = line.slice(0, 1200)
  if (size + l.length > 55000) {
    chunks.push([])
    size = 0
  }
  chunks.at(-1).push(l)
  size += l.length + 1
}
chunks.slice(0, 10).forEach((c, i) => console.log(`::notice title=Template quality ${i + 1}/${Math.min(chunks.length, 10)}::${escape(c.join('\n'))}`))
