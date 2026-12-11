// 사이트 스크린샷: 디자인을 바꾸는 PR이 전후를 나란히 보여 준다. CI의 shots 잡이 부르고 아티팩트로 올린다.
// 사용: node scripts/shots.mjs before=../base/_site after=_site  → shots/before-home-light.png …
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { join, normalize, resolve } from 'node:path'

import { chromium } from 'playwright'

const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png' }
const PAGES = [
  ['home-light', 'index.html', 'light'],
  ['home-dark', 'index.html', 'dark'],
  ['components-light', 'components/', 'light'],
  ['component-switch-dark', 'components/switch/', 'dark'],
  ['component-button-light', 'components/button/', 'light'],
  ['templates-light', 'templates/', 'light'],
  // 폰 폭: 위쪽 막대, 배지와 설치 줄이 접히거나 잘리는지 본다
  ['home-phone-light', 'index.html', 'light', '', 360],
  ['templates-phone-dark', 'templates/', 'dark', '', 360],
  // 유리 무대만: 화면 밖의 유리는 GPU를 아끼려고 필터를 떼어 두므로 전체 페이지 캡처에는 평평하게 나온다.
  // 무대를 화면에 올린 다음 화면만 찍어야 실제로 보이는 유리가 찍힌다
  ['stage-light', 'index.html', 'light', '#try'],
  ['stage-dark', 'index.html', 'dark', '#try'],
]

/** 정적 파일 서버: 배포처럼 HTTP로 띄운다 (file://는 저장소와 모듈이 다르게 군다). */
function serve(root) {
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[/\\]+/, '')
    const file = join(root, path.endsWith('/') || path === '' ? path + 'index.html' : path)
    if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) return res.writeHead(404).end()
    res.writeHead(200, { 'content-type': TYPES[file.split('.').pop()] ?? 'application/octet-stream' }).end(readFileSync(file))
  })
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)))
}

const sites = process.argv.slice(2).map((arg) => arg.split('='))
mkdirSync('shots', { recursive: true })
const browser = await chromium.launch()
try {
  for (const [label, dir] of sites) {
    const root = resolve(dir) + '/'
    const server = await serve(root)
    const origin = 'http://127.0.0.1:' + server.address().port
    for (const [name, path, colorScheme, focus, width = 1280] of PAGES) {
      // 움직임을 줄여서 들어오는 효과 없이 내용이 처음부터 보이게 한다. 배율 1: 잘린 캡처는 배율이 크면 필터를 잃는다
      const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1, colorScheme, reducedMotion: 'reduce' })
      const page = await context.newPage()
      const response = await page.goto(origin + '/' + path)
      if (response?.ok()) {
        if (focus) await page.evaluate((selector) => document.querySelector(selector)?.scrollIntoView({ block: 'start' }), focus)
        await page.waitForTimeout(1200)
        await page.screenshot({ path: `shots/${label}-${name}.png`, fullPage: !focus })
        console.log(`shots/${label}-${name}.png`)
      } else console.log(`${label}: ${path} is missing, skipped`)
      await context.close()
    }
    server.close()
  }
} finally {
  await browser.close()
}
