// 빌드된 사이트(_site/)를 검사한다: 홈의 테마 전환, 모든 템플릿, 갤러리.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { after, before, describe, it } from 'node:test'
import { join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

import { chromium } from 'playwright'

import { findDeadControls } from './lib/dead.mjs'
import { crop, decodePng, diffRatio } from './lib/png.mjs'
import { COMPONENTS } from '../scripts/components.mjs'

const SITE = fileURLToPath(new URL('../_site/', import.meta.url))
// file:// 에서는 헤드리스 Chromium이 새로 고침 뒤 localStorage를 가끔 잃는다. 배포처럼 HTTP로 띄운다
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', json: 'application/json', txt: 'text/plain; charset=utf-8', svg: 'image/svg+xml', webp: 'image/webp' }
let origin = ''
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[/\\]+/, '')
  const file = join(SITE, path.endsWith('/') || path === '' ? path + 'index.html' : path)
  if (!file.startsWith(SITE) || !existsSync(file) || !statSync(file).isFile()) return res.writeHead(404).end()
  res.writeHead(200, { 'content-type': TYPES[file.split('.').pop()] ?? 'application/octet-stream' }).end(readFileSync(file))
})
const url = (path) => origin + '/' + path
const templates = readdirSync(SITE + 'templates').filter((f) => /^\d{2,4}-.*\.html$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b))

let browser
before(async () => {
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  origin = 'http://127.0.0.1:' + server.address().port
  browser = await chromium.launch()
})
after(async () => {
  await browser?.close()
  server.close()
})

async function open(path, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1100, height: 800 }, ...options })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto(url(path))
  await page.waitForTimeout(500)
  // 여러 페이지를 동시에 돌리면 기계가 바쁘다: 글꼴, 끝이 있는 움직임, 유리 부착이 끝날 때까지 기다린다
  // (끝나지 않으면 그대로 검사해 실패를 보인다)
  await page
    .waitForFunction(
      () =>
        document.fonts.status === 'loaded' &&
        document.getAnimations().every((a) => a.playState !== 'running' || !Number.isFinite(a.effect?.getComputedTiming().endTime)) &&
        [...document.querySelectorAll('[data-glass]')].every((e) => e.offsetWidth === 0 || e.hasAttribute('data-tobiglass')),
      null,
      { timeout: 5000 },
    )
    .catch(() => {})
  return { page, errors, close: () => context.close() }
}

const background = (page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

/** WCAG 대비: 본문 글자색과 배경색. */
const contrast = (page) =>
  page.evaluate(() => {
    const lum = (rgb) => {
      const [r, g, b] = rgb.match(/[\d.]+/g).slice(0, 3).map((v) => {
        const c = Number(v) / 255
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const style = getComputedStyle(document.body)
    const [a, b] = [lum(style.color), lum(style.backgroundColor)].sort((x, y) => y - x)
    return (a + 0.05) / (b + 0.05)
  })

describe('home', () => {
  it('follows the system theme, and the switch overrides and remembers it', async () => {
    const light = await open('index.html', { colorScheme: 'light' })
    const lightBg = await background(light.page)
    assert.ok((await contrast(light.page)) >= 7)
    await light.close()

    const { page, errors, close } = await open('index.html', { colorScheme: 'dark' })
    const darkBg = await background(page)
    assert.notEqual(darkBg, lightBg)
    assert.ok((await contrast(page)) >= 7)
    const toggle = page.locator('#theme')
    assert.equal(await toggle.getAttribute('aria-label'), 'Switch to light theme')
    await toggle.click()
    assert.equal(await background(page), lightBg)
    assert.equal(await toggle.getAttribute('aria-label'), 'Switch to dark theme')
    await page.reload()
    assert.equal(await background(page), lightBg, 'the choice survives a reload')
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light')
    assert.deepEqual(errors, [])
    await close()
  })

  it('moves in, counts the real number of templates, and every control responds', async () => {
    const { page, errors, close } = await open('index.html', { viewport: { width: 1280, height: 900 } })
    assert.equal(await page.evaluate(() => document.documentElement.hasAttribute('data-tobi-motion')), true)
    await page.evaluate(() => document.getElementById('template-count').scrollIntoView())
    await page.waitForFunction((n) => document.getElementById('template-count').textContent === String(n), templates.length)
    assert.deepEqual(await findDeadControls(page), [])
    // 헤더에 가려지지 않게 내려간다
    await page.locator('#primary').click()
    await page.waitForFunction(() => { const y = document.querySelector('#start h2').getBoundingClientRect().top; return y > 60 && y < 200 })
    assert.deepEqual(errors, [])
    await close()
  })

  it('draws its glass, opens the dialog and shows a toast', async () => {
    const { page, errors, close } = await open('index.html')
    const modes = await page.evaluate(() => [...document.querySelectorAll('[data-glass]')].filter((e) => e.offsetWidth > 0).map((e) => e.getAttribute('data-tobiglass')))
    assert.ok(modes.length >= 8 && modes.every((m) => m === 'refract' || m === 'frost'), modes.join())
    await page.locator('#open-dialog').click()
    assert.equal(await page.evaluate(() => document.getElementById('dialog').shadowRoot.querySelector('dialog').open), true)
    await page.keyboard.press('Escape')
    await page.locator('#show-toast').click()
    assert.equal(await page.evaluate(() => document.querySelector('tobi-toaster').shadowRoot.querySelectorAll('.toast').length), 1)
    assert.deepEqual(errors, [])
    await close()
  })

  // 배포 사이트 그대로 굴절하는지 화소로 본다. 줄무늬를 무대 뒤에 깔아 굽은 것이 화소에 드러나게 한다.
  // 전체 페이지 캡처는 화면에서 먼 유리(필터를 떼어 둔 상태)를 찍으므로 무대를 화면에 올린 뒤 화면만 찍는다
  for (const deviceScaleFactor of [1, 2]) {
    it(`bends the page behind the stage at device pixel ratio ${deviceScaleFactor}`, async () => {
      const { page, errors, close } = await open('index.html', { viewport: { width: 1280, height: 900 }, deviceScaleFactor, reducedMotion: 'reduce' })
      await page.addStyleTag({ content: '.scene{background:repeating-linear-gradient(45deg,#e11d48 0 10px,#fff 10px 20px,#2563eb 20px 30px)!important}' })
      const card = await page.evaluate(async () => {
        document.getElementById('try').scrollIntoView({ block: 'start' })
        const el = document.querySelector('#stage .card')
        // 스크롤이 멈추고 0.25초 뒤에 굴절이 다시 붙는다
        await new Promise((r) => setTimeout(r, 500))
        await TobiGlass.glassOf(el).ready
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
        const r = el.getBoundingClientRect()
        return { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) }
      })
      // 화면에 보이는 유리는 전부 굴절 필터를 건다 (강제로 frost인 패널만 빼고)
      const flat = await page.evaluate(() =>
        [...document.querySelectorAll('[data-glass]')]
          .filter((e) => {
            const r = e.getBoundingClientRect()
            return e.offsetWidth > 0 && e.getAttribute('data-glass') !== 'frost' && r.bottom > 0 && r.top < innerHeight
          })
          .filter((e) => e.getAttribute('data-tobiglass') !== 'refract' || !getComputedStyle(e).backdropFilter.includes('url('))
          .map((e) => `${e.className || e.tagName}: ${e.getAttribute('data-tobiglass')} ${getComputedStyle(e).backdropFilter}`),
      )
      assert.deepEqual(flat, [])
      const shot = async () => {
        const image = decodePng(await page.screenshot())
        const d = deviceScaleFactor
        // 왼쪽 테두리 띠 (bevel 30, 글자는 안쪽 여백 너머에 있다)
        return { rim: crop(image, (card.x + 3) * d, Math.round(card.y + card.height / 2 - 20) * d, 22 * d, 40 * d) }
      }
      const bent = await shot()
      await page.evaluate(async () => {
        const glass = TobiGlass.glassOf(document.querySelector('#stage .card'))
        glass.update({ depth: 0 })
        await glass.ready
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      })
      const straight = await shot()
      const moved = diffRatio(bent.rim, straight.rim)
      console.log(`site stage at dpr ${deviceScaleFactor}: ${(moved * 100).toFixed(1)}% of rim pixels move with refraction`)
      assert.ok(moved > 0.25, `rim pixels should move (${moved})`)
      assert.deepEqual(errors, [])
      await close()
    })
  }

  // 무대 뒤 배경이 움직이면 그 위 유리 필터가 프레임마다 모두 다시 계산된다: 늘 움직이면 첫 화면과 스크롤이 끊긴다.
  // 그래서 포인터가 무대 위에 있는 동안만, 스크롤하지 않을 때만 움직인다
  it('moves the stage backdrop only under the pointer, and never while scrolling', async () => {
    const { page, errors, close } = await open('index.html', { viewport: { width: 1280, height: 900 } })
    const live = () => page.evaluate(() => document.getElementById('stage').hasAttribute('data-live'))
    const running = () => page.evaluate(() => document.querySelector('#stage .scene').getAnimations({ subtree: true }).some((a) => a.playState === 'running'))
    await page.evaluate(() => document.getElementById('try').scrollIntoView({ block: 'start', behavior: 'instant' }))
    await page.waitForTimeout(200)
    assert.equal(await live(), false, 'still on arrival')
    assert.equal(await running(), false)
    const box = await page.locator('#stage .card').boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.waitForTimeout(100)
    assert.equal(await live(), true, 'moves under the pointer')
    assert.equal(await running(), true)
    // 스크롤 이벤트는 합성기가 스크롤한 뒤 한두 프레임 늦게 온다: 바뀔 때까지 기다린다 (2초 안에 안 바뀌면 실패)
    const until = (on) => page.waitForFunction((on) => document.getElementById('stage').hasAttribute('data-live') === on, on, { timeout: 2000 }).then(() => true, () => false)
    const top = await page.evaluate(() => scrollY)
    await page.mouse.wheel(0, 120)
    assert.equal(await until(false), true, 'still while scrolling')
    assert.ok((await page.evaluate(() => scrollY)) > top, 'the wheel scrolled')
    assert.equal(await until(true), true, 'moves again once the scroll stops')
    await page.mouse.move(2, 2)
    assert.equal(await until(false), true, 'still once the pointer leaves')
    assert.deepEqual(errors, [])
    await close()
  })

  it('fits a phone', async () => {
    const { page, errors, close } = await open('index.html', { viewport: { width: 375, height: 800 } })
    assert.ok((await overflow(page)) <= 0)
    // 지원 표는 옆으로 밀지 않아도 다 보여야 한다
    assert.ok(await page.$eval('[aria-label="Browser support table"]', (e) => e.scrollWidth <= e.clientWidth), 'the support table scrolls sideways on a phone')
    assert.deepEqual(errors, [])
    await close()
  })
})

// 템플릿마다 자기 컨텍스트를 연다: 넷씩 동시에 돌려 CI 시간을 줄인다 (하나씩이면 30분이 넘는다)
describe('templates', { concurrency: 4 }, () => {
  it('there is at least one', () => assert.ok(templates.length >= 8))

  for (const file of templates) {
    it(`${file}: draws glass, fits a phone, has both themes, moves, and every control responds`, async () => {
      const seen = {}
      for (const colorScheme of ['light', 'dark']) {
        const { page, errors, close } = await open('templates/' + file, { colorScheme, viewport: { width: 375, height: 760 } })
        const modes = await page.evaluate(() => [...document.querySelectorAll('[data-glass]')].filter((e) => e.offsetWidth > 0).map((e) => e.getAttribute('data-tobiglass')))
        assert.ok(modes.length > 0 && modes.every((m) => m === 'refract' || m === 'frost'), `${colorScheme}: ${modes.join()}`)
        assert.ok((await overflow(page)) <= 0, `${colorScheme}: overflows a phone by ${await overflow(page)}px`)
        seen[colorScheme] = await page.evaluate(() => getComputedStyle(document.body).color)
        // 글꼴은 기계마다 폭이 다르다: 더 넓은 글꼴에서도 넘치지 않아야 한다
        if (colorScheme === 'light') {
          const stress = await page.addStyleTag({ content: '*{letter-spacing:.04em!important;font-family:"DejaVu Sans",sans-serif!important}' })
          await page.waitForTimeout(150)
          assert.ok((await overflow(page)) <= 0, `overflows a phone by ${await overflow(page)}px with a wider font`)
          await stress.evaluate((el) => el.remove())
        }
        // 이름 없는 버튼·링크·입력이 없어야 한다
        const unnamed = await page.evaluate(() =>
          [...document.querySelectorAll('button,a[href],input,tobi-switch,tobi-slider,tobi-segmented,tobi-checkbox')]
            .filter((el) => !(el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.textContent.trim() || el.closest('label')?.textContent.trim()))
            .map((el) => el.outerHTML.slice(0, 80)),
        )
        assert.deepEqual(unnamed, [], `${colorScheme}: controls without a name`)
        assert.deepEqual(errors, [], colorScheme)
        // data-theme 가 시스템 설정을 이긴다
        const other = colorScheme === 'light' ? 'dark' : 'light'
        await page.evaluate((t) => (document.documentElement.dataset.theme = t), other)
        seen[colorScheme + '>' + other] = await page.evaluate(() => getComputedStyle(document.body).color)
        await close()
      }
      // 눌러서 아무 일도 없는 버튼이나 링크가 없어야 하고, 들어오는 움직임이 끝나면 전부 보여야 한다
      const { page, errors, close } = await open('templates/' + file, { viewport: { width: 1280, height: 900 } })
      await page.waitForFunction(() => ![...document.querySelectorAll('[data-reveal]')].some((e) => e.getBoundingClientRect().top < innerHeight * 0.9 && e.offsetWidth > 0 && e.getAttribute('data-revealed') !== 'done'), null, { timeout: 5000 })
      assert.ok((await page.locator('[data-reveal]').count()) > 0, 'uses entrance motion')
      assert.deepEqual(await findDeadControls(page), [], 'controls that do nothing when pressed')
      assert.deepEqual(errors, [])
      await close()
      assert.notEqual(seen.light, seen.dark, 'text colour must differ between themes')
      assert.equal(seen['light>dark'], seen.dark)
      assert.equal(seen['dark>light'], seen.light)
    })
  }

  it('sign-in validates, names the problem and signs in', async () => {
    const { page, close } = await open('templates/02-sign-in.html')
    await page.locator('button[type=submit]').click()
    assert.equal(await page.locator('input[name=email]').getAttribute('aria-invalid'), 'true')
    assert.equal(await page.locator('#err').textContent(), 'Enter a valid email address.')
    await page.locator('input[name=email]').fill('a@b.co')
    await page.locator('input[name=password]').fill('longenough')
    await page.locator('button[type=submit]').click()
    assert.equal(await page.evaluate(() => document.querySelector('tobi-toaster').shadowRoot.querySelector('.title').textContent), 'Signed in')
    await close()
  })

  it('pricing switches every price', async () => {
    const { page, close } = await open('templates/03-pricing.html')
    await page.locator('button[value=yearly]').click()
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('[data-monthly]')].map((e) => e.textContent)), ['$0', '$20', '$50'])
    await close()
  })

  it('confirm deletes only after the dialog, and undo restores', async () => {
    const { page, close } = await open('templates/07-confirm.html')
    // 지울 수 있는 첫 파일 줄
    const i = await page.locator('#list li:has(.del)').first().getAttribute('data-i')
    const row = page.locator(`#list li[data-i="${i}"]`)
    await row.locator('.del').click()
    await page.locator('[data-close=cancel]').click()
    await page.waitForTimeout(150)
    assert.equal(await row.isVisible(), true)
    // 취소하면 누른 휴지통 단추로 초점이 돌아온다
    assert.equal(await row.locator('.del').evaluate((b) => b === document.activeElement), true)
    await row.locator('.del').click()
    await page.locator('[data-close=trash]').click()
    // close 이벤트는 네이티브 dialog 처럼 다음 태스크에 온다
    await row.waitFor({ state: 'detached' })
    await page.locator('tobi-toaster').getByRole('button', { name: 'Undo' }).click()
    await row.waitFor({ state: 'visible' })
    await close()
  })
})

// 유리는 뒤의 픽셀이 바뀔 때마다 필터를 다시 그린다: 끝없는 움직임은 할 일이 있는 동안만 돈다
describe('endless motion', () => {
  const looping = templates.filter((f) => /infinite|Infinity/.test(readFileSync(SITE + 'templates/' + f, 'utf8')))
  const running = (page) =>
    page.evaluate(() =>
      document
        .getAnimations()
        .filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity)
        .map((a) => {
          const t = a.effect.target
          return (a.animationName || 'animation') + ' on ' + (t?.id ? '#' + t.id : (t?.className?.baseVal ?? t?.className ?? t?.tagName ?? '?')) + (a.effect.pseudoElement ?? '')
        }),
    )
  it('finds the pages that loop', () => assert.ok(looping.length > 0))
  for (const file of looping) {
    it(`${file}: stops looping once its work is done, and never loops under reduced motion`, async () => {
      // 장식 점과 고리는 몇 번 뒤 멈추고, 로딩 표시는 일이 끝나면 멈춘다: 10초 뒤에는 아무것도 돌지 않는다
      const { page, close } = await open('templates/' + file, { viewport: { width: 1280, height: 900 } })
      await page.waitForTimeout(10000)
      assert.deepEqual(await running(page), [], 'still looping after 10 s')
      await close()
      const still = await open('templates/' + file, { viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })
      assert.deepEqual(await running(still.page), [], 'looping under reduced motion')
      await still.close()
    })
  }
})

describe('library controls in templates', () => {
  const source = (f) => readFileSync(SITE + 'templates/' + f, 'utf8')
  const using = templates.filter((f) => /<tobi-(radio-group|listbox|disclosure)\b/.test(source(f)))
  it('finds the pages that use them', () => assert.ok(using.length >= 30))
  for (const file of using) {
    it(`${file}: radio groups, listboxes and disclosures upgrade, carry a name and answer keys and clicks`, async () => {
      const { page, errors, close } = await open('templates/' + file)
      await page.evaluate(() => window.TobiGlass.loadControls())
      // 보이는 것만 본다: 닫힌 대화상자나 아직 안 온 단계 안의 것은 그 화면에서 따로 쓰인다
      const report = await page.evaluate(() => {
        const visible = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'
        const named = (el) => {
          const ids = el.getAttribute('aria-labelledby')
          const text = ids ? ids.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ') : el.getAttribute('aria-label') ?? ''
          return text.trim().length > 0 || (el.id && document.querySelector(`label[for="${el.id}"]`)?.textContent.trim())
        }
        const out = []
        for (const tag of ['tobi-radio-group', 'tobi-listbox', 'tobi-disclosure']) {
          for (const el of document.querySelectorAll(tag)) {
            if (!customElements.get(tag)) out.push(tag + ' is not defined')
            else if (visible(el) && tag !== 'tobi-disclosure' && !named(el)) out.push(tag + (el.id ? '#' + el.id : '') + ' has no name')
          }
        }
        return out
      })
      assert.deepEqual(report, [])
      // 라디오 묶음: 탭 정지에서 화살표가 고른 것을 옮긴다 (오른쪽에서 왼쪽 쓰기와 가로·세로를 모두 받도록 아래 화살표와 오른쪽 화살표 중 하나라도)
      const groups = page.locator('tobi-radio-group:visible')
      for (let i = 0; i < (await groups.count()); i++) {
        const group = groups.nth(i)
        const enabled = await group.evaluate((g) => g.querySelectorAll('tobi-radio:not([disabled])').length)
        if (enabled < 2 || (await group.evaluate((g) => g.hasAttribute('disabled')))) continue
        const stop = group.locator('tobi-radio[tabindex="0"]').first()
        await stop.focus()
        const before = await group.evaluate((g) => g.value)
        await page.keyboard.press('ArrowDown')
        let after = await group.evaluate((g) => g.value)
        if (after === before) {
          await page.keyboard.press('ArrowRight')
          after = await group.evaluate((g) => g.value)
        }
        assert.notEqual(after, before, `radio group ${i + 1} did not move with the arrow keys`)
        assert.equal(await group.locator('tobi-radio[checked]').count(), 1)
      }
      // 펼침: 첫 요약 줄을 누르면 열림이 바뀌고, 다시 누르면 돌아온다
      const summary = page.locator('tobi-disclosure:visible > details > summary').first()
      if (await summary.count()) {
        const details = summary.locator('..')
        const was = await details.evaluate((d) => d.open)
        await summary.click()
        await page.waitForFunction((d) => !d.hasAttribute('data-moving'), await details.elementHandle(), { timeout: 3000 })
        assert.equal(await details.evaluate((d) => d.open), !was)
        await summary.click()
        await page.waitForFunction((d) => !d.hasAttribute('data-moving'), await details.elementHandle(), { timeout: 3000 })
        assert.equal(await details.evaluate((d) => d.open), was)
      }
      assert.deepEqual(errors, [])
      await close()
    })
  }
})

describe('gallery and API', () => {
  it('lists every template, filters, and copies code and prompt', async () => {
    const { page, errors, close } = await open('templates/index.html')
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    // 한 번에 24개씩 보인다: 더 보기를 끝까지 누르면 전부다
    assert.equal(await page.locator('article').count(), templates.length)
    assert.equal(await page.locator('article:visible').count(), Math.min(24, templates.length))
    assert.equal(await page.locator('#count').textContent(), templates.length + ' templates')
    for (let i = 0; i < 200 && (await page.locator('#more').isVisible()); i++) await page.locator('#more').click()
    assert.equal(await page.locator('article:visible').count(), templates.length)
    await page.locator('#q').fill('pricing table monthly')
    assert.deepEqual(await page.locator('article:visible').evaluateAll((list) => list.map((a) => a.id)), ['03'])
    assert.equal(await page.locator('#count').textContent(), '1 template')
    await page.locator('#q').fill('zzzz')
    assert.equal(await page.locator('#empty').isVisible(), true)
    await page.locator('#q').fill('')
    await page.locator('#cat button[value=Auth]').click()
    assert.deepEqual([...new Set(await page.locator('article:visible .cat').allTextContents())], ['Auth'])
    const card = page.locator('article[id="02"]')
    // 코드는 누를 때 가져온다: 클립보드가 바뀔 때까지 기다린다
    const copied = async (start) => {
      for (let i = 0; i < 50; i++) {
        const text = await page.evaluate(() => navigator.clipboard.readText())
        if (text.startsWith(start)) return text
        await page.waitForTimeout(100)
      }
      return ''
    }
    await card.getByRole('button', { name: 'Copy code' }).click()
    const code = await copied('<!-- tobiglass template 02 ')
    assert.match(code, /^<!-- tobiglass template 02 /)
    assert.match(code, /<script src="https:\/\/tobilife\.github\.io\/tobiglass\/tobiglass\.global\.js"><\/script>/)
    await card.getByRole('button', { name: 'Copy prompt' }).click()
    const text = await copied('Port this')
    assert.match(text, /^Port this tobiglass template into my project\./)
    assert.ok(text.includes(code))
    // file:// 에서는 iframe 이 다른 출처로 취급되어 autofocus 경고가 날 수 있다: 그 외의 오류는 없어야 한다
    assert.deepEqual(errors.filter((e) => !e.includes('cross-origin subframe')), [])
    await close()
  })

  it('shows pictures, not live pages, and opens one live preview at a time', async () => {
    const { page, errors, close } = await open('templates/index.html', { colorScheme: 'dark' })
    // 목록에는 iframe 도, 유리도 없다: 템플릿 수와 상관없이 GPU 부담이 같다
    assert.equal(await page.locator('iframe').count(), 0)
    const img = page.locator('article[id="01"] .frame img')
    await img.scrollIntoViewIfNeeded()
    await page.waitForFunction(() => document.querySelector('article[id="01"] .frame img').complete)
    assert.match(await img.getAttribute('src'), /thumbs\/01-dark\.webp$/)
    assert.ok((await img.evaluate((i) => i.naturalWidth)) > 0, 'thumbnail loads')
    await page.locator('article[id="01"] .frame').click()
    assert.equal(await page.locator('#preview').evaluate((d) => d.open), true)
    assert.equal(await page.locator('iframe').count(), 1)
    await page.locator('article[id="02"] .frame').evaluate((b) => b.click())
    assert.equal(await page.locator('iframe').count(), 1)
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('#preview').evaluate((d) => d.open), false)
    await page.waitForFunction(() => document.querySelectorAll('iframe').length === 0, null, { timeout: 2000 })
    // 테마를 바꾸면 그림도 바뀐다
    await page.locator('#theme').click()
    assert.match(await img.getAttribute('src'), /thumbs\/01-light\.webp$/)
    assert.deepEqual(errors, [])
    await close()
  })

  it('the switch themes the gallery', async () => {
    const { page, close } = await open('templates/index.html', { colorScheme: 'light' })
    const before = await background(page)
    await page.locator('#theme').click()
    assert.notEqual(await background(page), before)
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark')
    await close()
  })

  it('the catalog, code files and llms.txt agree with the templates', () => {
    const catalog = JSON.parse(readFileSync(SITE + 'api/v1/catalog.json', 'utf8'))
    assert.equal(catalog.count, templates.length)
    assert.deepEqual(catalog.templates.map((t) => `${t.id}-${t.slug}.html`), templates)
    const llms = readFileSync(SITE + 'llms.txt', 'utf8')
    for (const t of catalog.templates) {
      assert.ok(readFileSync(SITE + `api/v1/t/${t.id}.html`, 'utf8').includes('<!doctype html>'))
      assert.ok(readFileSync(SITE + `api/v1/t/${t.id}.prompt.txt`, 'utf8').includes(t.title))
      assert.ok(llms.includes(`api/v1/t/${t.id}.html`))
    }
  })
})

describe('design themes', () => {
  it('lists every theme with its picture, filters by genre and copies a prompt', async () => {
    const { page, errors, close } = await open('themes/', { permissions: ['clipboard-read', 'clipboard-write'] })
    const index = JSON.parse(readFileSync(SITE + 'api/v1/themes.json', 'utf8'))
    assert.ok(index.count >= 1 && index.count === index.themes.length)
    await page.waitForSelector('article.theme')
    assert.equal(await page.locator('article.theme').count(), index.count)
    // 그림이 실제로 그려졌는지
    await page.waitForFunction(() => [...document.images].slice(0, 2).every((i) => i.complete && i.naturalWidth > 0))
    const genre = index.themes[0].genre
    await page.getByRole('button', { name: genre, exact: true }).click()
    assert.equal(await page.locator('article.theme').count(), index.themes.filter((t) => t.genre === genre).length)
    await page.locator('article.theme .btn', { hasText: 'Copy prompt' }).first().click()
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), /tobiglass-design skill with the [a-z-]+ theme/)
    assert.deepEqual(errors, [])
    await close()
  })

  it('the example page built with the skill draws glass and runs its timer', async () => {
    const { page, errors, close } = await open('themes/tidal/')
    await page.waitForSelector('[data-tobiglass]')
    await page.click('#start')
    await page.waitForFunction(() => /Breathe in/.test(document.getElementById('cue').textContent))
    assert.deepEqual(errors, [])
    assert.deepEqual(await findDeadControls(page), [])
    await close()
  })
})

describe('icons', () => {
  it('lists every icon, searches, restyles and copies', async () => {
    const { page, errors, close } = await open('icons/', { permissions: ['clipboard-read', 'clipboard-write'] })
    const api = JSON.parse(readFileSync(SITE + 'api/v1/icons.json', 'utf8'))
    assert.ok(api.count > 2000)
    await page.waitForFunction(() => document.querySelectorAll('.cell').length > 2000)
    assert.equal(await page.textContent('#total'), api.count.toLocaleString('en'))
    // 처음엔 한 쪽만 그린다
    assert.equal(await page.locator('.cell:not([hidden])').count(), 240)
    assert.equal(await page.locator('.cell:not([hidden]) svg').count(), 240)

    await page.fill('#q', 'arrow right')
    await page.waitForFunction(() => document.querySelector('#count').textContent.includes('icon'))
    const names = await page.$$eval('.cell:not([hidden]) span', (s) => s.map((e) => e.textContent))
    assert.ok(names.includes('arrow-right'))
    assert.ok(names.length < 120)
    // 검색어(tags)로도 찾는다
    await page.fill('#q', 'next page')
    assert.ok((await page.$$eval('.cell:not([hidden]) span', (s) => s.map((e) => e.textContent))).includes('arrow-right'))

    // 직접 그린 아이콘만 골라 본다
    await page.fill('#q', '')
    await page.click('#set button[value=tobiglass]')
    const own = api.icons.filter((i) => i.set === 'tobiglass')
    assert.ok(own.length >= 25)
    assert.equal(await page.textContent('#own-total'), String(own.length))
    await page.waitForFunction((n) => document.querySelectorAll('.cell:not([hidden])').length === n, own.length)
    assert.ok((await page.$$eval('.cell:not([hidden]) span', (s) => s.map((e) => e.textContent))).includes('window-sunk'))
    await page.fill('#q', 'next page')
    await page.click('#set button[value=all]')

    await page.click('#variant button[value=duo]')
    assert.match(await page.innerHTML('.cell:not([hidden]) svg'), /^<g opacity="\.22"/)

    await page.click('.cell:not([hidden]) >> nth=0')
    await page.waitForFunction(() => document.getElementById('detail').open)
    assert.equal(await page.locator('#detail-stage tobi-icon').count(), 3)
    await page.waitForFunction(() => document.querySelector('#detail-stage tobi-icon[tile]')?.hasAttribute('data-tobiglass'))
    await page.click('[data-copy=element]')
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^<tobi-icon name="[a-z0-9-]+" variant="duo"><\/tobi-icon>$/)
    await page.click('[data-copy=svg]')
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^<svg [^>]*viewBox="0 0 24 24"/)
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.getElementById('detail').open)
    // 닫으면 미리보기 유리도 없앤다 (close 이벤트는 open 이 false 가 된 다음 비동기로 온다)
    await page.waitForFunction(() => document.querySelectorAll('#detail-stage tobi-icon').length === 0)
    assert.equal(await overflow(page), 0)
    assert.deepEqual(errors, [])
    await close()
  })

  it('every icon has a file, and llms.txt points to them', () => {
    const api = JSON.parse(readFileSync(SITE + 'api/v1/icons.json', 'utf8'))
    for (const icon of api.icons) assert.match(readFileSync(SITE + `api/v1/icons/${icon.name}.svg`, 'utf8'), /^<svg [^>]+>(<[a-z]+ [^>]+\/>)+<\/svg>\n$/)
    assert.ok(readFileSync(SITE + 'llms.txt', 'utf8').includes('api/v1/icons.json'))
  })

  it('fits a phone', async () => {
    const { page, errors, close } = await open('icons/', { viewport: { width: 375, height: 740 } })
    await page.waitForFunction(() => document.querySelectorAll('.cell').length > 2000)
    assert.equal(await overflow(page), 0)
    assert.deepEqual(errors, [])
    await close()
  })
})

describe('React components', () => {
  const registry = JSON.parse(readFileSync(SITE + 'r/registry.json', 'utf8'))
  // 데모에 유리가 없는 것 (scripts/components.mjs의 flat): 입력칸 계열과 진행 막대는 오목한 칸(well), 키캡은 기본으로 유리가 없다, 콤보박스는 목록을 열어야 유리가 보인다
  const flat = new Set(COMPONENTS.filter((c) => c.flat).map((c) => c.name))

  it('lists every component in the registry, the index and llms.txt', async () => {
    assert.equal(registry.$schema, 'https://ui.shadcn.com/schema/registry.json')
    assert.ok(registry.items.length >= 16)
    const llms = readFileSync(SITE + 'llms.txt', 'utf8')
    for (const item of registry.items) {
      const file = JSON.parse(readFileSync(SITE + `r/${item.name}.json`, 'utf8'))
      assert.equal(file.$schema, 'https://ui.shadcn.com/schema/registry-item.json')
      assert.equal(file.type, 'registry:ui')
      assert.ok(file.dependencies.includes('tobiglass'))
      assert.equal(file.files.length, 1)
      assert.match(file.files[0].content, new RegExp(`export \\* from 'tobiglass/react/${item.name}'`))
      assert.ok(existsSync(SITE + `components/${item.name}/index.html`), item.name)
      assert.ok(llms.includes(item.name), item.name)
    }
    const { page, errors, close } = await open('components/')
    const links = await page.$$eval('main a[href]', (a) => a.map((e) => e.getAttribute('href')))
    for (const item of registry.items) assert.ok(links.some((href) => href.replace(/^\.\//, '') === `${item.name}/`), item.name)
    assert.equal(await overflow(page), 0)
    assert.deepEqual(errors, [])
    await close()
  })

  for (const { name } of JSON.parse(readFileSync(SITE + 'r/registry.json', 'utf8')).items) {
    it(`${name}: the live example renders`, async () => {
      const { page, errors, close } = await open(`components/${name}/`)
      await page.waitForFunction(() => document.querySelector('#demo')?.children.length > 0)
      if (!flat.has(name)) await page.waitForFunction(() => document.querySelector('#demo [data-tobiglass]'))
      assert.equal(await overflow(page), 0)
      assert.deepEqual(errors, [])
      await close()
    })
  }

  it('the index fits a phone', async () => {
    const { page, errors, close } = await open('components/', { viewport: { width: 375, height: 740 } })
    assert.equal(await overflow(page), 0)
    // 거르개 알약은 화면 안에서 옆으로 넘긴다: fieldset 이 내용 폭만큼 늘어나 화면 밖으로 밀면 안 된다
    const box = await page.$eval('.filters', (e) => e.getBoundingClientRect().right)
    assert.ok(box <= 375, `the filters reach ${box}px`)
    assert.deepEqual(errors, [])
    await close()
  })

  it('fits a phone and follows the theme switch', async () => {
    const { page, errors, close } = await open('components/dialog/', { viewport: { width: 375, height: 740 }, colorScheme: 'light' })
    await page.waitForFunction(() => document.querySelector('#demo')?.children.length > 0)
    assert.equal(await overflow(page), 0)
    const before = await background(page)
    await page.click('#theme')
    assert.notEqual(await background(page), before)
    // 대화상자가 열리고 Escape로 닫힌다
    await page.click('#demo button')
    await page.waitForSelector('[data-slot=dialog-content]')
    await page.keyboard.press('Escape')
    await page.waitForSelector('[data-slot=dialog-content]', { state: 'detached' })
    assert.deepEqual(errors, [])
    await close()
  })
})
