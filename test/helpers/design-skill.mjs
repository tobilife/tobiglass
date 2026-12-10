// 디자인 스킬 테스트용 노드 도우미: 테스트 파일이 node 타입 없이 타입 검사를 통과하도록 여기로 뺀다
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const SKILL = fileURLToPath(new URL('../../skills/tobiglass-design', import.meta.url))
export const THEMES = join(SKILL, 'references/themes')

export const themeFiles = () => readdirSync(THEMES).filter((f) => f.endsWith('.md')).sort()
export const themeSource = (file) => readFileSync(join(THEMES, file), 'utf8')
export const themeIndex = () => JSON.parse(readFileSync(join(THEMES, 'index.json'), 'utf8')).themes
export const hasPicture = (slug) => readdirSync(THEMES).includes(`${slug}.webp`)
export const bytes = (text) => Buffer.byteLength(text)
export const example = (name) => join(SKILL, 'examples', name, 'index.html')

// 렌더 없이 lint 를 돌려 결과를 받는다 (FAIL 이면 종료 코드가 1 이라 stdout 을 꺼낸다)
export function lint(file) {
  let out
  try {
    out = execFileSync(process.execPath, [join(SKILL, 'scripts/lint.mjs'), file, '--json'], { encoding: 'utf8' })
  } catch (e) {
    out = e.stdout
  }
  return JSON.parse(out).results
}

export function writeTemp(name, text) {
  const file = join(mkdtempSync(join(tmpdir(), 'tobiglass-lint-')), name)
  writeFileSync(file, text)
  return file
}

// 테마가 예로 드는 템플릿 번호가 실제로 있는지 보려고 템플릿 번호를 모은다
export const templateIds = () => readdirSync(fileURLToPath(new URL('../../templates', import.meta.url))).map((f) => /^(\d{2,4})-/.exec(f)?.[1]).filter(Boolean)
