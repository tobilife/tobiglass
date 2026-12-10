// 진짜 포인터로 눌러 보고, 누르는 동안과 놓은 뒤 화면이 어두운 것으로 덮이지 않는지 본다.
// element.click()은 pointerdown/up이 없어 누름 효과(스프링)를 건너뛰고, 화면도 보지 않는다.
import { decodePng } from './png.mjs'

const luma = (png) => {
  const { width, height, data } = decodePng(png)
  const out = new Float32Array(width * height)
  for (let i = 0, p = 0; p < out.length; i += 4, p++) out[p] = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]
  return out
}

/** 이전보다 `step` 이상 어두워진 화소의 비율. */
export const darkened = (before, after, step = 90) => {
  let n = 0
  for (let i = 0; i < before.length; i++) if (before[i] - after[i] > step) n++
  return n / before.length
}

/**
 * 보이는 버튼 몇 개를 진짜로 눌러 본다. 각 버튼마다 누르는 중, 놓은 직후, 가라앉은 뒤의 화면을
 * 누르기 전과 비교해 가장 많이 어두워진 비율을 돌려준다. 다이얼로그가 열리는 버튼은 뺀다 (배경을 일부러 어둡게 한다).
 */
export async function pressAndLook(page, { limit = 3 } = {}) {
  const targets = await page.evaluate((limit) => {
    const inView = (e) => {
      const r = e.getBoundingClientRect()
      return r.width > 0 && r.height > 0 && r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth
    }
    const list = [...document.querySelectorAll('[data-toast],[data-glass-press],button')].filter(
      (e) => inView(e) && !e.disabled && !e.closest('a[href]:not([href^="#"])') && !/dialog|modal/i.test(e.getAttribute('aria-haspopup') ?? '') && !e.hasAttribute('data-open'),
    )
    return [...new Set(list)].slice(0, limit).map((e, i) => {
      e.setAttribute('data-press-probe', String(i))
      return i
    })
  }, limit)
  const results = []
  for (const i of targets) {
    const sel = `[data-press-probe="${i}"]`
    // 앞의 누름이 버튼을 없앴거나 가렸으면 건너뛴다
    const box = await page.locator(sel).boundingBox({ timeout: 500 }).catch(() => null)
    if (!box || box.y < 0 || box.y + box.height > (page.viewportSize()?.height ?? 0)) continue
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.waitForTimeout(150)
    const base = luma(await page.screenshot())
    const y0 = await page.evaluate(() => scrollY)
    await page.mouse.down()
    await page.waitForTimeout(90)
    const down = luma(await page.screenshot())
    await page.mouse.up()
    await page.waitForTimeout(60)
    const up = luma(await page.screenshot())
    await page.waitForTimeout(700)
    const opened = await page.evaluate(() => !!document.querySelector('dialog[open],tobi-dialog[open]'))
    const later = luma(await page.screenshot())
    const name = await page.locator(sel).evaluate((e) => (e.getAttribute('aria-label') || e.textContent).trim().replace(/\s+/g, ' ').slice(0, 30)).catch(() => sel)
    // 스크롤했다면 화면이 바뀐 것은 당연하다: 누르는 순간만 본다
    const scrolled = (await page.evaluate(() => scrollY)) !== y0
    if (!opened) results.push({ name, worst: scrolled ? darkened(base, down) : Math.max(darkened(base, down), darkened(base, up), darkened(base, later)) })
    if (scrolled) await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y0)
    await page.keyboard.press('Escape')
    await page.evaluate(() => document.querySelectorAll('tobi-dialog[open]').forEach((d) => d.close()))
    await page.mouse.move(2, 2)
    await page.waitForTimeout(150)
  }
  return results
}
