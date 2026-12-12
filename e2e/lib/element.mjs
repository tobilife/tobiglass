// 커스텀 요소 하나의 브라우저 시험 받침: e2e/elements/<이름>.html을 연다. 픽스처는 템플릿처럼 dist의 전역 번들 하나만 넣고,
// 늦게 붙는 컨트롤 파일은 전역 번들이 스스로 불러온다 (src/elements/load.ts): 그 길도 함께 시험한다.
// 엔진은 ENGINE(chromium 기본, webkit, firefox). Firefox는 CI에서 가상 화면 위에 창을 띄운다(HEADED=1).
import { fileURLToPath, pathToFileURL } from 'node:url'

import * as playwright from 'playwright'

export const ENGINE = process.env.ENGINE ?? 'chromium'

let browser

/**
 * 픽스처를 열고 `tag`가 정의될 때까지 기다린다. `dir`(ltr, rtl)과 Playwright 컨텍스트 옵션(reducedMotion, forcedColors …)을 받는다.
 * 돌려주는 errors에는 페이지 오류와 콘솔 오류가 쌓인다.
 */
export async function open(name, tag, { dir = 'ltr', viewport = { width: 640, height: 900 }, ...options } = {}) {
  browser ??= await playwright[ENGINE].launch({ headless: !process.env.HEADED })
  const context = await browser.newContext({ viewport, ...options })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  const url = pathToFileURL(fileURLToPath(new URL(`../elements/${name}.html`, import.meta.url))).href
  await page.goto(dir === 'rtl' ? `${url}?rtl` : url)
  // 컨트롤 파일이 오지 않으면 왜인지(페이지 오류, 로더의 말) 함께 알린다
  await page.waitForFunction((t) => customElements.get(t) !== undefined, tag, { timeout: 10000 }).catch((error) => {
    throw new Error(`<${tag}> was never defined (did tobiglass.controls.global.js load?): ${errors.join(' | ') || error.message}`)
  })
  // 정의된 뒤의 첫 다시 칠하기(마이크로태스크)와 한 프레임을 기다린다
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve())))
  return { page, errors, close: () => context.close() }
}

/** 모든 시험이 끝나면 브라우저를 닫는다 (node:test의 after에서 부른다). */
export async function shutdown() {
  await browser?.close()
  browser = undefined
}

/** 폼이 보낼 `name`의 값들. */
export const sent = (page, form, name) => page.evaluate(([f, n]) => new FormData(document.querySelector(f)).getAll(n), [form, name])

/** `selector`가 받은 이벤트 수를 세기 시작한다. `count(page, selector, type)`로 읽는다. */
export const listen = (page, selector, type) =>
  page.evaluate(
    ([s, t]) => {
      window.__events ??= {}
      const key = `${s} ${t}`
      window.__events[key] = 0
      document.querySelector(s).addEventListener(t, () => window.__events[key]++)
    },
    [selector, type],
  )
export const count = (page, selector, type) => page.evaluate((key) => window.__events?.[key] ?? 0, `${selector} ${type}`)

/** 초점 받은 요소의 글 (공백을 줄인다). */
export const focusedText = (page) => page.evaluate(() => (document.activeElement?.textContent ?? '').replace(/\s+/g, ' ').trim())
