// npm 타르볼 검사: 올라갈 파일이 dist와 문서 몇 개뿐인지, exports가 가리키는 파일이 모두 들어 있는지 본다.
// npm run build 다음에 돈다 (npm run check의 마지막 단계, 릴리스 워크플로).
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'))

// --ignore-scripts: 여기서는 목록만 본다 (빌드는 이미 끝났다)
const out = execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
  cwd: root,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'inherit'],
})
const [pack] = JSON.parse(out)
const files = new Set(pack.files.map((f) => f.path))
const problems = []

// 들어가도 되는 것: 빌드 결과, 라이선스와 고지, README, package.json. 그 밖의 것(src, test, templates, 설정 파일)은 실수다
const allowed = [/^dist\//, /^package\.json$/, /^LICENSE$/, /^NOTICE$/, /^README(\.[a-z]{2})?\.md$/i, /^CHANGELOG\.md$/]
for (const path of files) {
  if (!allowed.some((re) => re.test(path))) problems.push(`unexpected file in the tarball: ${path}`)
}
for (const path of ['package.json', 'LICENSE', 'NOTICE', 'README.md']) {
  if (!files.has(path)) problems.push(`missing from the tarball: ${path}`)
}

// exports, main, types, sideEffects가 가리키는 파일은 모두 있어야 한다
const targets = new Set()
const collect = (value) => {
  if (typeof value === 'string') targets.add(value)
  else if (value && typeof value === 'object') Object.values(value).forEach(collect)
}
collect(pkg.exports)
collect(pkg.main)
collect(pkg.types)
if (Array.isArray(pkg.sideEffects)) pkg.sideEffects.forEach(collect)
for (const target of targets) {
  const path = target.replace(/^\.\//, '')
  if (!files.has(path)) problems.push(`${target} is referenced by package.json but not in the tarball`)
}

const kb = (n) => `${(n / 1024).toFixed(1)} kB`
console.log(`${pack.filename}: ${files.size} files, ${kb(pack.size)} packed, ${kb(pack.unpackedSize)} unpacked`)
if (problems.length) {
  for (const p of problems) console.error(p)
  process.exit(1)
}
