import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { after, before, describe, it } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { chromium } from 'playwright'

import { pressAndLook } from './lib/press.mjs'

// 진짜 포인터로 누르는 동안과 놓은 뒤 화면이 어둡게 덮이지 않아야 한다. 전부 하면 오래 걸려서
// 다섯 개마다 하나와 홈을 본다 (템플릿은 같은 라이브러리를 쓴다)
const DIR = fileURLToPath(new URL('../templates/', import.meta.url))
const all = readdirSync(DIR).filter((f) => /^\d{2,4}-.*\.html$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b))
const sample = all.filter((_, i) => i % 5 === 0)
const LIMIT = 0.2

let browser
before(async () => (browser = await chromium.launch()))
after(async () => browser?.close())

describe('pressing with a real pointer', () => {
  for (const file of ['../demo/index.html', ...sample]) {
    it(`${file.replace('../demo/', 'home ')}: the screen does not go dark`, async () => {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'dark' })
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto(pathToFileURL(DIR + file).href)
      await page.waitForTimeout(1000)
      const results = await pressAndLook(page, { limit: 2 })
      for (const r of results) assert.ok(r.worst < LIMIT, `${r.name}: ${(r.worst * 100).toFixed(1)}% of the screen went dark`)
      assert.deepEqual(errors, [])
      await context.close()
    })
  }
})
