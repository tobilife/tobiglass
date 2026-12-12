// 템플릿 몇 개만 빨리 검사한다: 규칙, 폰 너비, 두 테마, 이름 없는 컨트롤. 스크린샷도 남긴다.
// 사용: node scripts/check-template.mjs [--shots <dir>] templates/09-foo.html …   (먼저 npm run build)
import { mkdirSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { chromium } from 'playwright'

import { findDeadControls } from '../e2e/lib/dead.mjs'
import { loadTemplates } from './templates.mjs'

const args = process.argv.slice(2)
const at = args.indexOf('--shots')
const shots = at >= 0 ? resolve(args.splice(at, 2)[1]) : null
const files = args.map((f) => basename(f))
if (!files.length) throw new Error('name at least one template file')
if (shots) mkdirSync(shots, { recursive: true })

const problems = []
try {
  loadTemplates()
} catch (e) {
  // 다른 사람이 쓰고 있는 파일의 문제는 넘긴다
  for (const line of String(e.message).split('\n')) if (files.some((f) => line.trim().startsWith(f + ':'))) problems.push(line.trim())
}

const browser = await chromium.launch()
for (const file of files) {
  const seen = {}
  for (const colorScheme of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width: 375, height: 760 }, colorScheme })
    const page = await context.newPage()
    const fail = (why) => problems.push(`${file}: ${colorScheme}: ${why}`)
    page.on('pageerror', (e) => fail('script error: ' + e.message))
    page.on('console', (m) => m.type() === 'error' && fail('console error: ' + m.text()))
    await page.goto(pathToFileURL(resolve('templates', file)).href)
    await page.waitForTimeout(500)
    const modes = await page.evaluate(() => [...document.querySelectorAll('[data-glass]')].filter((e) => e.offsetWidth > 0).map((e) => e.getAttribute('data-tobiglass')))
    if (!modes.length || !modes.every((m) => m === 'refract' || m === 'frost')) fail('no visible glass was drawn: ' + modes.join())
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    if (over > 0) fail(`overflows a 375px phone by ${over}px`)
    // 글꼴은 기계마다 폭이 다르다: 더 넓은 글꼴에서도 넘치지 않아야 한다
    const stress = await page.addStyleTag({ content: '*{letter-spacing:.04em!important;font-family:"DejaVu Sans",sans-serif!important}' })
    await page.waitForTimeout(150)
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    if (wide > 0) fail(`overflows a 375px phone by ${wide}px with a wider font (letter-spacing .04em)`)
    await stress.evaluate((el) => el.remove())
    const unnamed = await page.evaluate(() =>
      [...document.querySelectorAll('button,a[href],input,tobi-switch,tobi-slider,tobi-segmented,tobi-checkbox,tobi-radio-group,tobi-listbox')]
        // 묶음과 목록은 안의 글(선택지)이 이름이 아니다: aria-label이나 aria-labelledby가 있어야 한다
        .filter((el) => !(el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || (!el.matches('tobi-radio-group,tobi-listbox') && (el.textContent.trim() || el.closest('label')?.textContent.trim()))))
        .map((el) => el.outerHTML.slice(0, 80)),
    )
    if (unnamed.length) fail('controls without a name: ' + unnamed.join(' | '))
    seen[colorScheme] = await page.evaluate(() => getComputedStyle(document.body).color)
    const other = colorScheme === 'light' ? 'dark' : 'light'
    await page.evaluate((t) => (document.documentElement.dataset.theme = t), other)
    seen[colorScheme + '>' + other] = await page.evaluate(() => getComputedStyle(document.body).color)
    if (shots) {
      await page.evaluate(() => delete document.documentElement.dataset.theme)
      // 들어오는 움직임이 끝난 뒤에 찍는다
      const settled = () => page.waitForFunction(() => ![...document.querySelectorAll('[data-revealed=in]')].length, null, { timeout: 4000 }).catch(() => {})
      await settled()
      await page.screenshot({ path: `${shots}/${file.replace('.html', '')}-${colorScheme}-phone.png` })
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.waitForTimeout(300)
      await settled()
      await page.screenshot({ path: `${shots}/${file.replace('.html', '')}-${colorScheme}.png` })
    }
    if (colorScheme === 'dark') {
      // 마지막에: 누르면 화면이 바뀐다
      await page.evaluate(() => delete document.documentElement.dataset.theme)
      await page.setViewportSize({ width: 1280, height: 900 })
      await page.waitForTimeout(200)
      const dead = await findDeadControls(page)
      if (dead.length) problems.push(`${file}: controls that do nothing when pressed: ${dead.join(' | ')}`)
    }
    await context.close()
  }
  if (seen.light === seen.dark) problems.push(`${file}: text colour is the same in both themes`)
  if (seen['light>dark'] !== seen.dark || seen['dark>light'] !== seen.light) problems.push(`${file}: data-theme does not override the system theme`)
}
await browser.close()

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log(`ok: ${files.length} template(s)`)
