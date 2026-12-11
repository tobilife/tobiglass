// README 영상의 재료: 배포된 사이트를 헤드리스 Chromium으로 열고, 화면을 한 장씩 찍어 장면별 PNG 묶음을 만든다.
// 프레임마다 스크롤 위치나 포인터를 정해 놓고 찍으므로 결과가 매번 같다 (실시간 녹화처럼 프레임이 빠지지 않는다).
// 쓰임: node scripts/tour/capture.mjs <출력 폴더>   (TOUR_URL로 다른 주소를 줄 수 있다)
// 장면 길이(프레임 수)는 scripts/tour/src/main.rs의 상수와 같아야 한다.
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

import { chromium } from 'playwright'

const OUT = process.argv[2] ?? 'scripts/tour/frames'
const BASE = (process.env.TOUR_URL ?? 'https://tobilife.github.io/tobiglass/').replace(/\/?$/, '/')
const FPS = 30
const WIDTH = 1280
const HEIGHT = 720

// 0..1 사이를 부드럽게 오가는 곡선
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))

const browser = await chromium.launch()
// 장치 픽셀 비율 1: 비율이 1보다 크면 헤드리스 Chromium이 잘라 찍은 화면에서 필터를 빼먹는다
const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1, colorScheme: 'dark', reducedMotion: 'no-preference' })
const page = await context.newPage()

/** 두 번의 animation frame을 기다려 유리가 새 위치를 그린 뒤 찍는다 */
async function shot(dir, index) {
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await page.screenshot({ path: join(dir, `${String(index).padStart(4, '0')}.png`) })
}

/** 페이지를 열고 그림과 글꼴이 다 오고, glass면 유리가 붙을 때까지 기다린다 (목록 페이지는 유리 대신 그림을 쓴다) */
async function open(path, glass = false) {
  await page.goto(BASE + path, { waitUntil: 'networkidle' })
  await page.addStyleTag({ content: 'html{scrollbar-width:none}' })
  await page.evaluate(() => document.fonts.ready)
  if (glass) await page.waitForSelector('[data-tobiglass]', { state: 'attached' })
  await page.waitForTimeout(800)
}

/** 처음 hold 프레임은 그대로 두고, 그다음 from에서 to까지 스크롤하며 frames장을 찍는다 */
async function scroll(name, frames, from, to, hold = 12) {
  const dir = join(OUT, name)
  mkdirSync(dir, { recursive: true })
  for (let i = 0; i < frames; i++) {
    const t = ease((i - hold) / (frames - hold - 1))
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(from + (to - from) * t))
    await shot(dir, i)
  }
  console.log(`${name}: ${frames} frames`)
}

// 1. 첫 화면에서 유리 무대까지 내려간다
await open('', true)
const stageTop = await page.evaluate(() => document.getElementById('stage').getBoundingClientRect().top + scrollY - 24)
await scroll('hero', 90, 0, stageTop, 18)

// 2. 무대의 렌즈를 끌어 타원을 그린다: 렌즈 뒤는 다시 그린 그림이 아니라 실제 페이지다
{
  const dir = join(OUT, 'lens')
  mkdirSync(dir, { recursive: true })
  const stage = await page.locator('#stage').boundingBox()
  const lens = await page.locator('#lens').boundingBox()
  const sx = lens.x + lens.width / 2
  const sy = lens.y + lens.height / 2
  const rx = Math.min(stage.width * 0.36, 440)
  const ry = Math.min(stage.height * 0.3, 150)
  await page.mouse.move(sx, sy)
  await page.mouse.down()
  const frames = 150
  for (let i = 0; i < frames; i++) {
    // 시작과 끝 10프레임은 멈춘다: 렌즈를 잡고 놓는 순간
    const angle = 2 * Math.PI * ease((i - 10) / (frames - 21))
    await page.mouse.move(sx - rx + rx * Math.cos(angle), sy + ry * Math.sin(angle) * 0.9)
    await shot(dir, i)
  }
  await page.mouse.up()
  console.log(`lens: ${frames} frames`)
}

// 3. 컴포넌트 목록을 훑는다
await open('components/')
await scroll('components', 105, 0, 760)

// 4. 템플릿 갤러리를 훑는다
await open('templates/')
await scroll('templates', 105, 0, 900)

await browser.close()
