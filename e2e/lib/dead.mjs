// 눌러도 아무 일도 일어나지 않는 버튼·링크를 찾는다.
// 반응으로 치는 것: DOM이나 토스트가 바뀜, 스크롤, 포커스 이동, 실제로 있는 #id 로 가는 링크.
// 반응으로 치지 않는 것: 누르지 않아도 혼자 바뀌는 곳(시계, 카운트다운), 앞서 누른 것의 여운
// (토스트가 사라짐, 스프링이 가라앉음). 이 둘을 걸러내지 않으면 죽은 컨트롤이 살아 있는 것으로 보인다.
export async function findDeadControls(page) {
  return page.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms))
    const name = (e) => (e.getAttribute('aria-label') || e.textContent.trim().replace(/\s+/g, ' ') || e.outerHTML).slice(0, 40)

    let records = []
    const watched = new WeakSet()
    const observer = new MutationObserver((list) => records.push(...list))
    const watch = () => {
      for (const root of [document.documentElement, ...[...document.querySelectorAll('*')].filter((n) => n.shadowRoot).map((n) => n.shadowRoot)]) {
        if (watched.has(root)) continue
        watched.add(root)
        observer.observe(root, { subtree: true, childList: true, attributes: true, characterData: true })
      }
    }
    const take = () => {
      records.push(...observer.takeRecords())
      const out = records
      records = []
      return out
    }
    const inToaster = (node) => {
      const root = node.getRootNode()
      return (root.host ?? (node.nodeType === 1 ? node : node.parentElement))?.closest?.('tobi-toaster') != null
    }

    // 혼자 바뀌는 곳을 먼저 배운다: 1초 주기의 시계까지 잡히도록 1.2초 동안 지켜본다.
    // 속성만 바뀐 곳은 그 속성만 잡음이다: 다이얼로그가 닫히며 속성을 바꿨다고 그 안의 글까지 잡음으로 치면
    // 다이얼로그를 여는 버튼이 죽은 것으로 보인다. 글이나 자식이 바뀐 곳만 그 안 전체가 잡음이다.
    const noisyAttrs = new Set()
    const noisyTrees = new Set()
    const learn = (list) => {
      for (const r of list) if (!inToaster(r.target)) (r.type === 'attributes' ? noisyAttrs : noisyTrees).add(r.target)
    }
    const isNoise = (r) => {
      if (noisyAttrs.has(r.target) || noisyTrees.has(r.target)) return true
      if (r.type === 'attributes') return false
      for (const n of noisyTrees) if (n.contains(r.target)) return true
      return false
    }
    // 처음 지켜보는 동안 새로 생긴 줄은 혼자 바뀌는 곳이 아니다 (한 번 붙고 끝나는 목록 줄).
    // 그 안에서 바뀐 것과 덧붙이기만 한 기록은 두 번 이상 되풀이될 때만 잡음으로 배운다
    const learnFirst = (list) => {
      const fresh = new Set(list.flatMap((r) => [...r.addedNodes]))
      const inFresh = (node) => {
        for (const f of fresh) if (f.contains(node)) return true
        return false
      }
      // 같은 곳의 같은 종류(속성이면 같은 속성)가 몇 번 바뀌었는지 센다
      const seen = new Map()
      const keep = []
      for (const r of list) {
        const oneOff = inFresh(r.target) || (r.type === 'childList' && r.removedNodes.length === 0)
        if (!oneOff) {
          keep.push(r)
          continue
        }
        const kinds = seen.get(r.target) ?? new Map()
        seen.set(r.target, kinds)
        const kind = r.type + ':' + (r.attributeName ?? '')
        const n = (kinds.get(kind) ?? 0) + 1
        kinds.set(kind, n)
        if (n === 2) keep.push(r)
      }
      learn(keep)
    }
    // 페이지 말고 띠·목록 같은 요소가 스크롤된 것도 반응이다. 혼자 계속 스크롤되는 곳은 잡음으로 배운다
    let scrolled = new Set()
    const noisyScrollers = new Set()
    document.addEventListener('scroll', (ev) => scrolled.add(ev.target), { capture: true, passive: true })
    const takeScrolls = () => {
      const out = [...scrolled].filter((t) => !noisyScrollers.has(t))
      scrolled = new Set()
      return out
    }
    watch()
    await wait(1200)
    learnFirst(take())
    for (const t of takeScrolls()) noisyScrollers.add(t)

    // 앞선 클릭의 여운이 끝나기를 기다린다. 끝나지 않으면 그것도 혼자 바뀌는 곳이다
    const settle = async () => {
      take()
      takeScrolls()
      for (let i = 0; i < 12; i++) {
        await wait(100)
        const list = take().filter((r) => !isNoise(r) && !inToaster(r.target))
        // 앞선 클릭이 시작한 부드러운 스크롤도 끝나기를 기다린다
        const scrolls = takeScrolls()
        if (list.length === 0 && scrolls.length === 0) return
        if (i === 11) {
          learn(list)
          for (const t of scrolls) noisyScrollers.add(t)
        }
      }
    }
    // 토스터 안에서는 새 토스트가 생긴 것만 반응이다 (사라지는 것은 앞선 클릭의 여운)
    const counts = (r) => !isNoise(r) && (!inToaster(r.target) || [...r.addedNodes].some((n) => n.nodeType === 1))

    const controls = [...document.querySelectorAll('button,a[href]')]
    const dead = []
    // 지금 누를 수 없는 컨트롤은 건너뛴다
    const unpressable = (e) =>
      !e.isConnected || e.offsetWidth === 0 || e.disabled || e.getAttribute('aria-disabled') === 'true' ||
      // 닫힌(닫히는 중인) 다이얼로그 안의 버튼은 화면에 남아 있어도 누를 수 없는 것이다
      e.closest('tobi-dialog:not([open]),dialog:not([open]),[inert]') != null
    for (const e of controls) {
      if (unpressable(e)) continue
      const href = e.getAttribute('href')
      if (href?.startsWith('#') && href.length > 1 && document.getElementById(href.slice(1))) continue
      // 다른 페이지로 가는 링크는 반응이 있는 것이다 (누르면 이 페이지를 떠난다)
      if (href !== null && !href.startsWith('#')) continue
      watch()
      await settle()
      // 앞선 클릭이 늦게 목록을 다시 그리면 기다리는 사이 이 컨트롤이 떨어져 나갈 수 있다 (240번 시리즈 전환)
      if (unpressable(e)) continue
      const before = { y: scrollY, x: scrollX, focus: document.activeElement, toasters: document.querySelectorAll('tobi-toaster').length }
      e.click()
      let changed = false
      // 반응이 오는 대로 멈춘다. 넷씩 동시에 도는 CI에서는 부드러운 스크롤이나 다이얼로그가 320ms 넘게 늦게 시작할 수 있어 1초까지 기다린다
      for (let i = 0; i < 25 && !changed; i++) {
        await wait(40)
        changed = take().some(counts) || takeScrolls().length > 0
      }
      const responded = changed || scrollY !== before.y || scrollX !== before.x || document.activeElement !== before.focus || document.querySelectorAll('tobi-toaster').length !== before.toasters
      if (!responded) dead.push(name(e))
      // 다음 컨트롤을 누를 수 있게 떠 있는 것을 닫는다
      document.querySelectorAll('tobi-dialog[open]').forEach((d) => d.close())
    }
    observer.disconnect()
    return dead
  })
}
