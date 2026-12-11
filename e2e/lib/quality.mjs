// 템플릿 품질 검사: 실제로 그려진 화면에서 글자 대비, 누르는 크기, 키보드 포커스 표시를 잰다.
// 유리는 뒤를 굴절시키므로 CSS 배경색으로는 대비를 알 수 없다. 그래서 글자만 투명하게 한 화면을 찍어
// 글자 바로 뒤의 화소를 읽는다.

/** sRGB 0–255 → 상대 휘도 (WCAG 2). */
export function luminance(r, g, b) {
  const f = (v) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}

export function ratio(l1, l2) {
  const [a, b] = l1 > l2 ? [l1, l2] : [l2, l1]
  return (a + 0.05) / (b + 0.05)
}

/** 큰 글자(24px 이상, 또는 18.66px 이상 굵게)는 3:1, 나머지는 4.5:1. */
export const required = (fontSize, fontWeight) => (fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700) ? 3 : 4.5)

/**
 * 글자 상자 뒤 화소들과 글자색의 대비.
 * 배경이 고르지 않으면 가장 나쁜 쪽을 본다: 어두운 글자는 배경의 밝기 하위 20% 지점, 밝은 글자는 상위 20% 지점.
 * (맨 끝 화소는 결·점 무늬 잡음이라 쓰지 않는다)
 * color: [r,g,b,a] (a 는 조상 opacity 까지 곱한 값).
 */
export function textContrast(image, box, color) {
  const x0 = Math.max(0, Math.floor(box.x))
  const y0 = Math.max(0, Math.floor(box.y))
  const x1 = Math.min(image.width, Math.ceil(box.x + box.width))
  const y1 = Math.min(image.height, Math.ceil(box.y + box.height))
  const pixels = []
  // 큰 상자는 듬성듬성 읽는다
  const step = Math.max(1, Math.floor(Math.sqrt(((x1 - x0) * (y1 - y0)) / 4000)))
  for (let y = y0; y < y1; y += step)
    for (let x = x0; x < x1; x += step) {
      const i = (y * image.width + x) * 4
      pixels.push([image.data[i], image.data[i + 1], image.data[i + 2]])
    }
  if (!pixels.length) return null
  const lums = pixels.map((p) => ({ p, l: luminance(p[0], p[1], p[2]) })).sort((a, b) => a.l - b.l)
  const [r, g, b, a] = color
  // 글자색을 배경 위에 섞는다 (반투명 글자)
  const over = (bg) => [r * a + bg[0] * (1 - a), g * a + bg[1] * (1 - a), b * a + bg[2] * (1 - a)]
  const median = lums[Math.floor(lums.length / 2)].p
  const ink = over(median)
  const inkL = luminance(...ink)
  const darkText = inkL < lums[Math.floor(lums.length / 2)].l
  const worst = lums[Math.min(lums.length - 1, Math.floor(lums.length * (darkText ? 0.2 : 0.8)))].p
  return ratio(luminance(...over(worst)), luminance(...worst))
}

/** 페이지 안에서: 보이는 글자 조각마다 상자, 색(투명도 포함), 크기, 굵기. 문서 좌표 (CSS px). */
export function collectText(page) {
  return page.evaluate(() => {
    const out = []
    // 어떤 색 표기든(oklch, color-mix 결과 등) 캔버스에 칠해 sRGB 값으로 읽는다
    const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const rgba = (color) => {
      pen.clearRect(0, 0, 1, 1)
      pen.fillStyle = color
      pen.fillRect(0, 0, 1, 1)
      const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data
      // 반투명은 미리 곱해지지 않은 값으로 돌려받는다
      return [r, g, b, a / 255]
    }
    // 가림 검사 동안 모든 것이 눌리게 해서, 맨 위에 있는 것을 elementFromPoint 로 찾는다
    const probe = document.createElement('style')
    probe.textContent = '*{pointer-events:auto!important}'
    document.head.append(probe)
    const pinned = (e) => {
      for (; e && e !== document.body; e = e.parentElement) {
        const p = getComputedStyle(e).position
        if (p === 'fixed' || p === 'sticky') return e
      }
      return null
    }
    // 스크롤 상자나 overflow 로 잘린 바깥의 글, 고정 막대에 가려진 글은 보이지 않으므로 재지 않는다
    // 열린 모달 대화상자 밖의 글, 그리고 data-scrim 이 붙은 막(가운데 구멍이 그 상자다)으로 어둡게 덮인 글은 지금 쓰는 글이 아니다
    const modal = [...document.querySelectorAll('dialog,[aria-modal="true"]')].find((d) => (d.matches('dialog') ? d.matches(':modal') : d.checkVisibility()))
    const scrims = [...document.querySelectorAll('[data-scrim]')].filter((d) => d.checkVisibility()).map((d) => d.getBoundingClientRect())
    // 보이는 부분만 남긴 상자를 돌려준다. 보이지 않으면 null.
    // 스크롤 상자나 overflow 로 잘린 부분은 잘라 내고(잘린 바깥의 밝은 배경을 재지 않게),
    // 고정 막대에 가려졌거나, 열린 모달 밖이거나, data-scrim 막 아래인 글은 지금 보는 글이 아니다
    // 화면에 붙어 있는 막대들 (fixed, 그리고 지금 붙어 있을 수 있는 sticky)
    const bars = [...document.querySelectorAll('body *')].filter((e) => {
      const p = getComputedStyle(e).position
      return (p === 'fixed' || p === 'sticky') && e.checkVisibility()
    })
    const shown = (el, rect, size) => {
      let l = rect.left, t = rect.top, r = rect.right, b = rect.bottom
      for (let e = el; e && e !== document.body; e = e.parentElement) {
        if (getComputedStyle(e).overflow === 'visible') continue
        const c = e.getBoundingClientRect()
        l = Math.max(l, c.left); t = Math.max(t, c.top); r = Math.min(r, c.right); b = Math.min(b, c.bottom)
      }
      // 줄의 윗부분이나 아랫부분만 막대 밑에 들어가 있으면, 막대 밑 부분은 잘라 낸다 (막대 색을 글자 배경으로 재지 않게)
      for (const bar of bars) {
        if (bar.contains(el) || el.contains(bar)) continue
        const c = bar.getBoundingClientRect()
        const ol = Math.max(l, c.left), ot = Math.max(t, c.top), or = Math.min(r, c.right), ob = Math.min(b, c.bottom)
        if (or - ol < 1 || ob - ot < 1) continue
        const top = document.elementFromPoint((ol + or) / 2, (ot + ob) / 2)
        if (!top || !(top === bar || bar.contains(top))) continue
        if (c.left <= l && c.right >= r) {
          if (c.top <= t) t = Math.max(t, c.bottom)
          else if (c.bottom >= b) b = Math.min(b, c.top)
        } else if (c.top <= t && c.bottom >= b) {
          if (c.left <= l) l = Math.max(l, c.right)
          else if (c.right >= r) r = Math.min(r, c.left)
        }
      }
      // 글자 반쪽도 안 되는 조각(가로로 잘린 칩 끝, 막대 밑으로 들어간 줄 끝)은 읽는 글이 아니다
      const least = 2 + size * 0.4
      if (r - l < Math.max(2, Math.min(least, rect.width)) || b - t < Math.max(2, Math.min(least, rect.height))) return null
      const cx = (l + r) / 2
      const cy = (t + b) / 2
      if (el.closest('[inert]')) return null
      if (modal && !modal.contains(el)) return null
      if (scrims.length && !el.closest('dialog,[role="dialog"],[role="alertdialog"]') && !scrims.some((s) => cx >= s.left && cx <= s.right && cy >= s.top && cy <= s.bottom)) return null
      const box = { left: l, top: t, width: r - l, height: b - t }
      if (cx < 0 || cy < 0 || cx >= innerWidth || cy >= innerHeight) return box
      const hit = document.elementFromPoint(cx, cy)
      if (!hit || hit === el || el.contains(hit) || hit.contains(el)) return box
      const bar = pinned(hit)
      return bar && !bar.contains(el) ? null : box
    }
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent.trim()) continue
      const el = node.parentElement
      if (!el || el.closest('svg,script,style,noscript,[aria-hidden="true"],[hidden],tobi-toaster,option,textarea,select')) continue
      // 비활성 컨트롤의 글자는 대비 기준에서 빠진다 (WCAG 1.4.3 예외)
      if (el.closest('[disabled],[aria-disabled="true"]')) continue
      const style = getComputedStyle(el)
      if (style.visibility !== 'visible' || style.display === 'contents') continue
      // 화면 밖으로 감춘 글(스크린 리더 전용)은 건너뛴다
      if (style.position === 'absolute' && (style.clip === 'rect(0px, 0px, 0px, 0px)' || style.clipPath === 'inset(50%)')) continue
      let alpha = 1
      for (let e = el; e && alpha > 0.05; e = e.parentElement) alpha *= Number(getComputedStyle(e).opacity)
      if (alpha <= 0.05) continue
      const [r, g, b, a0] = rgba(style.color)
      const range = document.createRange()
      range.selectNodeContents(node)
      // 줄마다 따로 잰다: 여러 줄 문단 전체 상자는 화면 경계에 걸려 어느 화면에서도 안 재질 수 있다
      for (const line of range.getClientRects()) {
        if (line.width < 2 || line.height < 2 || line.width * line.height <= 4) continue
        const rect = shown(el, line, parseFloat(style.fontSize))
        if (!rect) continue
        out.push({
          text: node.textContent.trim().replace(/\s+/g, ' ').slice(0, 40),
          where: el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : ''),
          box: { x: rect.left + scrollX, y: rect.top + scrollY, width: rect.width, height: rect.height },
          color: [r, g, b, a0 * alpha],
          size: parseFloat(style.fontSize),
          weight: Number(style.fontWeight) || 400,
        })
      }
    }
    probe.remove()
    return out
  })
}

/** 글자만 투명하게: 배경, 유리, 테두리, 그림은 그대로 둔다. */
export const HIDE_TEXT = '*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important;text-decoration-color:transparent!important}'

/**
 * 누르는 곳이 24×24 CSS px 보다 작으면서, 그 중심의 24px 원이 다른 누르는 곳과 겹치는 것 (WCAG 2.5.8).
 * 문장 안의 링크는 예외다.
 */
export function collectSmallTargets(page) {
  return page.evaluate(() => {
    const SEL = 'button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=switch],[role=checkbox],[role=radio],[role=option],[role=menuitem],tobi-switch,tobi-checkbox,tobi-slider,tobi-segmented'
    const items = [...document.querySelectorAll(SEL)]
      .filter((e) => !e.closest('[hidden],[aria-hidden="true"],tobi-toaster') && !e.matches('[disabled]'))
      .map((e) => ({ e, r: e.getBoundingClientRect(), s: getComputedStyle(e) }))
      .filter(({ r, s }) => r.width > 0 && r.height > 0 && s.visibility === 'visible' && Number(s.opacity) > 0.05)
    // 감춘 진짜 입력은 그것을 감싼 라벨이 누르는 곳이다
    const targets = items.filter(({ e, r }) => !(e.matches('input') && r.width * r.height < 30))
    const inline = (e) => {
      if (!e.matches('a')) return false
      const p = e.parentElement
      if (!p || getComputedStyle(e).display !== 'inline') return false
      return [...p.childNodes].some((n) => n !== e && n.nodeType === 3 && n.textContent.trim().length > 2)
    }
    const name = (e) => (e.getAttribute('aria-label') || e.textContent.trim().replace(/\s+/g, ' ') || e.tagName).slice(0, 30)
    const out = []
    for (const t of targets) {
      if (t.r.width >= 24 && t.r.height >= 24) continue
      if (inline(t.e) || t.e.closest('tobi-segmented,tobi-slider') !== t.e && t.e.closest('tobi-segmented,tobi-slider')) continue
      // 간격 예외: 중심에 지름 24px 원을 그려 다른 누르는 곳과 겹치지 않으면 된다
      const cx = t.r.left + t.r.width / 2
      const cy = t.r.top + t.r.height / 2
      const clash = targets.some((o) => {
        if (o === t || o.e.contains(t.e) || t.e.contains(o.e)) return false
        const nx = Math.max(o.r.left, Math.min(cx, o.r.right))
        const ny = Math.max(o.r.top, Math.min(cy, o.r.bottom))
        return Math.hypot(nx - cx, ny - cy) < 12
      })
      if (clash) out.push(`${name(t.e)} ${Math.round(t.r.width)}×${Math.round(t.r.height)}`)
    }
    return out
  })
}

/** 지금 포커스된 것: 그림자 안까지 내려가지 않고 문서에 보이는 바깥 요소. */
export function focused(page) {
  return page.evaluate(() => {
    const e = document.activeElement
    if (!e || e === document.body) return null
    e.scrollIntoView({ block: 'center', inline: 'nearest' })
    const r = e.getBoundingClientRect()
    const name = (e.getAttribute('aria-label') || e.textContent.trim().replace(/\s+/g, ' ') || e.tagName).slice(0, 30)
    const s = getComputedStyle(e)
    return { name, x: r.left, y: r.top, width: r.width, height: r.height, visible: r.width > 0 && r.height > 0 && s.visibility === 'visible' && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth }
  })
}
