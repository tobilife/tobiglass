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

    // 혼자 바뀌는 곳을 먼저 배운다: 1초 주기의 시계까지 잡히도록 1.2초 동안 지켜본다
    const noisy = new Set()
    const learn = (list) => {
      for (const r of list) if (!inToaster(r.target)) noisy.add(r.target)
    }
    const isNoise = (r) => {
      for (const n of noisy) if (n === r.target || (r.type !== 'attributes' && n.contains(r.target))) return true
      return false
    }
    watch()
    await wait(1200)
    learn(take())

    // 앞선 클릭의 여운이 끝나기를 기다린다. 끝나지 않으면 그것도 혼자 바뀌는 곳이다
    const settle = async () => {
      take()
      for (let i = 0; i < 12; i++) {
        await wait(100)
        const list = take().filter((r) => !isNoise(r) && !inToaster(r.target))
        if (list.length === 0) return
        if (i === 11) learn(list)
      }
    }
    // 토스터 안에서는 새 토스트가 생긴 것만 반응이다 (사라지는 것은 앞선 클릭의 여운)
    const counts = (r) => !isNoise(r) && (!inToaster(r.target) || [...r.addedNodes].some((n) => n.nodeType === 1))

    const controls = [...document.querySelectorAll('button,a[href]')]
    const dead = []
    for (const e of controls) {
      if (!e.isConnected || e.offsetWidth === 0 || e.disabled || e.getAttribute('aria-disabled') === 'true') continue
      // 닫힌(닫히는 중인) 다이얼로그 안의 버튼은 화면에 남아 있어도 누를 수 없는 것이다
      if (e.closest('tobi-dialog:not([open]),dialog:not([open]),[inert]')) continue
      const href = e.getAttribute('href')
      if (href?.startsWith('#') && href.length > 1 && document.getElementById(href.slice(1))) continue
      // 다른 페이지로 가는 링크는 반응이 있는 것이다 (누르면 이 페이지를 떠난다)
      if (href !== null && !href.startsWith('#')) continue
      watch()
      await settle()
      const before = { y: scrollY, x: scrollX, focus: document.activeElement, toasters: document.querySelectorAll('tobi-toaster').length }
      e.click()
      let changed = false
      for (let i = 0; i < 8 && !changed; i++) {
        await wait(40)
        changed = take().some(counts)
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
