// Tailwind v4 와 같이 쓸 때: utilities 가 기본 스타일을 이기고, 클래스로 켜고 바꾸고 끈다.
import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

import { chromium } from 'playwright'

import { compileV4 } from '../scripts/tailwind.mjs'

const BUNDLE = fileURLToPath(new URL('../dist/tobiglass.global.js', import.meta.url))

const BODY = `
<main class="min-h-screen p-10 bg-[linear-gradient(135deg,#0ea5e9,#f43f5e)]">
  <button id="plain" class="tobi-glass glass-refract glass-depth-40 rounded-full px-6 py-3">Plain</button>
  <button id="styled" class="tobi-glass glass-refract rounded-2xl px-6 py-3 bg-sky-500/20 shadow-xl">Styled</button>
  <div id="tinted" class="tobi-glass glass-refract glass-tint-white/30 rounded-3xl w-64 h-32"></div>
  <div id="dark" class="tobi-glass glass-refract dark:glass-off rounded-3xl w-64 h-32"></div>
  <button id="press" class="tobi-glass tobi-press glass-refract rounded-full px-6 py-3">Press</button>
  <div id="manual" class="rounded-3xl w-40 h-20"></div>
</main>`

const CSS = '@import "tailwindcss";\n@import "tobiglass/tailwind.css";\n@custom-variant dark (&:where(.dark, .dark *));'
// 후보 클래스: 본문에서 뽑는다 (Tailwind 의 파일 스캔 대신)
const candidates = [...new Set(BODY.match(/class="([^"]+)"/g).flatMap((m) => m.slice(7, -1).split(/\s+/)))]
candidates.push('glass-frost', 'glass-depth-8', 'dark')

let browser
let page
let css
const errors = []

before(async () => {
  css = await compileV4(CSS, candidates)
  browser = await chromium.launch()
})
after(async () => {
  await browser?.close()
})

beforeEach(async () => {
  await page?.context().close()
  const context = await browser.newContext({ viewport: { width: 900, height: 900 } })
  page = await context.newPage()
  errors.length = 0
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setContent(`<!doctype html><html><head><style>${css}</style></head><body>${BODY}</body></html>`)
  await page.addScriptTag({ path: BUNDLE })
  await page.waitForFunction(() => document.querySelectorAll('[data-tobiglass]').length >= 5)
  await page.evaluate(() => Promise.all([...document.querySelectorAll('[data-tobiglass]')].map((e) => TobiGlass.glassOf(e)?.ready)))
})

const look = (id) =>
  page.evaluate((id) => {
    const e = document.getElementById(id)
    const s = getComputedStyle(e)
    return {
      mode: e.getAttribute('data-tobiglass'),
      filter: s.backdropFilter,
      background: s.backgroundColor,
      shadow: s.boxShadow,
    }
  }, id)

describe('Tailwind v4', () => {
  it('class="tobi-glass" makes glass and reads glass-* utilities', async () => {
    const plain = await look('plain')
    assert.equal(plain.mode, 'refract')
    assert.match(plain.filter, /url\("?#tobiglass-/)
    // preflight 의 button{background-color:transparent} 보다 기본 틴트가 이긴다
    assert.equal(plain.background, 'rgba(255, 255, 255, 0.1)')
    const depth = await page.evaluate(() => getComputedStyle(document.getElementById('plain')).getPropertyValue('--glass-depth').trim())
    assert.equal(depth, '40')
    assert.deepEqual(errors, [])
  })

  it('ordinary utilities win over the base styles', async () => {
    const styled = await look('styled')
    assert.notEqual(styled.background, 'rgba(255, 255, 255, 0.1)', 'bg-sky-500/20 should win')
    assert.match(styled.background, /oklab|rgba|color/)
    assert.match(styled.shadow, /25px 50px -12px|0px 20px 25px -5px/, 'shadow-xl should win')
    const tinted = await look('tinted')
    assert.notEqual(tinted.background, 'rgba(255, 255, 255, 0.1)')
    assert.match(tinted.background, /0\.3\)|\/ 0\.3\)/)
  })

  it('follows class changes on the element and on an ancestor', async () => {
    await page.evaluate(() => document.getElementById('plain').classList.replace('glass-refract', 'glass-frost'))
    await page.waitForFunction(() => document.getElementById('plain').getAttribute('data-tobiglass') === 'frost')
    await page.evaluate(() => document.getElementById('plain').classList.replace('glass-frost', 'glass-refract'))
    await page.waitForFunction(() => document.getElementById('plain').getAttribute('data-tobiglass') === 'refract')

    assert.equal((await look('dark')).mode, 'refract')
    await page.evaluate(() => document.documentElement.classList.add('dark'))
    // off 는 유리를 걷는다: 표시 속성도 사라진다
    await page.waitForFunction(() => TobiGlass.glassOf(document.getElementById('dark')).mode === 'off')
    assert.equal((await look('dark')).filter, 'none')
    await page.evaluate(() => document.documentElement.classList.remove('dark'))
    await page.waitForFunction(() => document.getElementById('dark').getAttribute('data-tobiglass') === 'refract')
  })

  it('removing the class removes the glass; script-attached glass survives class changes', async () => {
    await page.evaluate(() => TobiGlass.attachGlass(document.getElementById('manual'), { mode: 'refract' }))
    await page.evaluate(() => document.getElementById('manual').classList.add('glass-depth-8'))
    await page.waitForTimeout(100)
    assert.equal((await look('manual')).mode, 'refract', 'manual glass must not be destroyed')

    await page.evaluate(() => document.getElementById('plain').classList.remove('tobi-glass'))
    await page.waitForFunction(() => !document.getElementById('plain').hasAttribute('data-tobiglass'))
    assert.equal(await page.evaluate(() => TobiGlass.glassOf(document.getElementById('plain'))), undefined)
  })

  it('class="tobi-press" adds the press', async () => {
    const box = await page.locator('#press').boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.waitForFunction(() => document.getElementById('press').style.scale !== '')
    await page.mouse.up()
    assert.deepEqual(errors, [])
  })
})
