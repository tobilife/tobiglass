// 컴포넌트 하나의 브라우저 시험 받침: 픽스처(e2e/components/<이름>.fixture.jsx)를 서버에서 렌더하고 브라우저에서 수화한 뒤 페이지를 연다.
// 엔진은 ENGINE(chromium 기본, webkit, firefox). Firefox는 CI에서 가상 화면 위에 창을 띄운다(HEADED=1), 시험 파일마다 제 화면에(OWN_DISPLAY=1).
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { build } from 'esbuild'
import * as playwright from 'playwright'

export const ENGINE = process.env.ENGINE ?? 'chromium'
const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const OUT = fileURLToPath(new URL('../.out/components/', import.meta.url))

let browser
const built = new Map()

/** 픽스처를 묶어 HTML 본문을 만든다. 같은 이름은 한 번만. */
async function prepare(name) {
  if (built.has(name)) return built.get(name)
  const job = (async () => {
    const dir = `${OUT}${name}/`
    mkdirSync(dir, { recursive: true })
    const fixture = `${ROOT}e2e/components/${name}.fixture.jsx`
    const common = { bundle: true, jsx: 'automatic', logLevel: 'error', define: { 'process.env.NODE_ENV': '"production"' } }
    // 수화가 끝나면(첫 effect) window.hydrated를 세운다. 서버와 다른 마크업은 hydrationErrors에 모은다
    // Ready는 아무것도 그리지 않으니 서버 마크업과 같고, 형제 App의 effect 뒤에 돈다
    const client = `import { createElement, Fragment, useEffect } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { App } from ${JSON.stringify(fixture)}
function Ready() { useEffect(() => { window.hydrated = true }, []); return null }
window.hydrationErrors = []
hydrateRoot(document.getElementById('root'), createElement(Fragment, null, createElement(App), createElement(Ready)), { onRecoverableError: (error) => window.hydrationErrors.push(String(error)) })`
    // 고전 스크립트로 묶는다: file:// 에서는 모듈 스크립트가 CORS로 막힌다
    await build({ ...common, stdin: { contents: client, resolveDir: ROOT, loader: 'jsx' }, outfile: `${dir}client.js`, platform: 'browser', format: 'iife' })
    await build({ ...common, entryPoints: [fixture], outfile: `${dir}app.mjs`, platform: 'node', format: 'esm', packages: 'external' })
    const { createElement } = await import('react')
    const { renderToString } = await import('react-dom/server')
    const { App } = await import(pathToFileURL(`${dir}app.mjs`).href)
    return { dir, body: renderToString(createElement(App)) }
  })()
  built.set(name, job)
  return job
}

/**
 * 픽스처를 연다. `dir`(ltr, rtl)과 Playwright 컨텍스트 옵션(reducedMotion, colorScheme, forcedColors …)을 받는다.
 * 돌려주는 errors에는 페이지 오류와 콘솔 오류가 쌓인다.
 */
export async function mount(name, { dir = 'ltr', viewport = { width: 640, height: 720 }, ...options } = {}) {
  const { dir: out, body } = await prepare(name)
  const file = `${out}${dir}.html`
  writeFileSync(
    file,
    `<!doctype html><html lang="en" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;padding:24px;font:14px/1.4 system-ui,sans-serif;background:linear-gradient(90deg,#e11d48,#2563eb)}#root{display:grid;gap:16px;justify-items:start}</style></head><body><div id="root">${body}</div><script src="client.js"></script></body></html>`,
  )
  browser ??= await launch()
  const context = await browser.newContext({ viewport, ...options })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto(pathToFileURL(file).href)
  await page.waitForFunction(() => window.hydrated === true)
  return {
    page,
    errors,
    /** 수화 중 서버와 달랐던 마크업 */
    hydrationErrors: () => page.evaluate(() => window.hydrationErrors),
    close: () => context.close(),
  }
}

let screen

/**
 * 가상 화면 하나를 이 프로세스 혼자 쓰도록 띄운다 (OWN_DISPLAY=1일 때).
 * node:test는 시험 파일을 여럿 나란히 돌린다. 창 관리자 없는 한 화면에 Firefox 창이 겹치면
 * 완전히 가려진 창은 그리기를 멈춰(rAF 0번, 문서 시계 정지) 열리던 판이 중간에 선다.
 */
function ownDisplay() {
  return new Promise((resolve, reject) => {
    screen = spawn('Xvfb', ['-displayfd', '3', '-screen', '0', '1280x1024x24', '-nolisten', 'tcp'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe'] })
    let out = ''
    screen.stdio[3].on('data', (d) => {
      out += d
      if (out.includes('\n')) resolve(`:${out.trim()}`)
    })
    screen.on('error', reject)
    screen.on('exit', (code) => reject(new Error(`Xvfb exited (${code})`)))
  })
}

async function launch() {
  const headed = !!process.env.HEADED
  const env = headed && process.env.OWN_DISPLAY ? { ...process.env, DISPLAY: await ownDisplay() } : undefined
  return playwright[ENGINE].launch({ headless: !headed, ...(env && { env }) })
}

/** 모든 시험이 끝나면 브라우저를 닫는다 (node:test의 after에서 부른다). */
export async function shutdown() {
  await browser?.close()
  browser = undefined
  screen?.kill()
  screen = undefined
}
