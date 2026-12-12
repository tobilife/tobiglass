// 컴포넌트 시험이 함께 쓰는 접근성 검사. 모두 페이지 안에서 계산한다.

/** 이름이 없는 조작 요소(버튼, 링크, 입력칸, 역할이 있는 요소)의 짧은 설명 목록. 비어 있어야 한다. */
export function unnamed(page, scope = '#root') {
  return page.evaluate((scope) => {
    const ROLES = 'a[href],button,input:not([type=hidden]),select,textarea,img,[role=button],[role=link],[role=checkbox],[role=switch],[role=radio],[role=tab],[role=menuitem],[role=option],[role=slider],[role=spinbutton],[role=combobox],[role=textbox],[role=img],[role=progressbar],[role=meter],[role=status],[role=alert],[role=group],[role=region],[role=navigation],[role=dialog],[role=alertdialog],nav,section[aria-label],section[aria-labelledby]'
    const text = (el) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim()
    const named = (el) => {
      if (el.closest('[aria-hidden=true]') || el.getClientRects().length === 0) return true
      const label = el.getAttribute('aria-label')
      if (label && label.trim()) return true
      const by = el.getAttribute('aria-labelledby')
      if (by && by.split(/\s+/).some((id) => text(document.getElementById(id)))) return true
      if (el.labels && [...el.labels].some((l) => text(l))) return true
      if (el.tagName === 'IMG') return el.hasAttribute('alt')
      if (el.getAttribute('title')) return true
      // 나무 안의 group은 가지의 자식 줄을 묶을 뿐이고, 이름은 그 가지(treeitem)가 준다 (WAI-ARIA 나무 패턴)
      if (el.getAttribute('role') === 'group' && el.matches('[data-slot=tree-group]')) return true
      // 역할이 이름을 내용에서 받지 않는 것: 이름이 따로 있어야 한다
      const role = el.getAttribute('role') ?? el.tagName.toLowerCase()
      if (['group', 'region', 'navigation', 'nav', 'section', 'dialog', 'alertdialog', 'progressbar', 'meter', 'textbox', 'input', 'select', 'textarea', 'combobox', 'slider', 'spinbutton'].includes(role)) return false
      if (role === 'status' || role === 'alert') return true
      return text(el) !== ''
    }
    return [...document.querySelector(scope).querySelectorAll(ROLES)].filter((el) => !named(el)).map((el) => el.outerHTML.slice(0, 120))
  }, scope)
}

/** Tab을 눌러 `selector`에 맞는 요소까지 간다. 못 가면 실패. 키보드로 왔으니 :focus-visible이 선다. */
export async function tabTo(page, selector, max = 40) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab')
    if (await page.evaluate((s) => document.activeElement?.matches(s) ?? false, selector)) return
  }
  throw new Error(`Tab never reached ${selector}`)
}

/**
 * Shift+Tab으로 뒤로 가서 `selector`에 맞는 요소까지 간다. 페이지 끝을 넘는 Tab은 엔진마다 다르다
 * (머리 있는 Firefox는 주소창으로 나가 돌아오지 않는다): 뒤에 있는 요소는 이것으로 찾아간다.
 */
export async function tabBackTo(page, selector, max = 40) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Shift+Tab')
    if (await page.evaluate((s) => document.activeElement?.matches(s) ?? false, selector)) return
  }
  throw new Error(`Shift+Tab never reached ${selector}`)
}

/** 지금 초점 받은 요소에 보이는 초점 링(외곽선이나 그림자)이 있는가. */
export function hasFocusRing(page) {
  return page.evaluate(() => {
    const el = document.activeElement
    if (!el || el === document.body) return false
    const s = getComputedStyle(el)
    const outline = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0
    return outline || (s.boxShadow !== 'none' && s.boxShadow !== '')
  })
}

/** `selector` 안에서 돌고 있는 CSS 애니메이션과 전환의 수. 동작 줄이기에서는 0이어야 한다(투명도만 바꾸는 것은 뺀다). */
export function moving(page, selector) {
  return page.evaluate((s) => {
    const el = document.querySelector(s)
    if (!el) throw new Error(`no ${s}`)
    return el
      .getAnimations({ subtree: true })
      .filter((a) => a.playState === 'running')
      .filter((a) => {
        const frames = a.effect?.getKeyframes?.() ?? []
        // 페이드만 하는 것은 움직임이 아니다
        return frames.some((f) => Object.keys(f).some((k) => !['offset', 'easing', 'composite', 'computedOffset', 'opacity'].includes(k)))
      }).length
  }, selector)
}

/** 요소 둘의 화면 위 가로 순서: `a`가 `b`보다 왼쪽이면 'left'. RTL에서 뒤집히는지 본다. */
export function sideOf(page, a, b) {
  return page.evaluate(
    ([a, b]) => {
      const ra = document.querySelector(a).getBoundingClientRect()
      const rb = document.querySelector(b).getBoundingClientRect()
      return ra.left + ra.width / 2 < rb.left + rb.width / 2 ? 'left' : 'right'
    },
    [a, b],
  )
}

/** 수화가 깨끗하게 끝났는가: 페이지 오류와 콘솔 오류, 서버와 다른 마크업, 이름 없는 조작 요소가 없어야 한다. */
export async function assertClean(assert, mounted) {
  assert.deepEqual(await mounted.hydrationErrors(), [], 'hydration mismatches')
  assert.deepEqual(mounted.errors, [], 'page errors')
  assert.deepEqual(await unnamed(mounted.page), [], 'unnamed controls')
}

/** 요소의 계산된 스타일 하나. */
export function styleOf(page, selector, property) {
  return page.evaluate(([s, p]) => getComputedStyle(document.querySelector(s)).getPropertyValue(p), [selector, property])
}
