// 눌러도 아무 일도 일어나지 않는 버튼·링크를 찾는다.
// 반응으로 치는 것: DOM이나 토스트가 바뀜, 스크롤, 포커스 이동, 실제로 있는 #id 로 가는 링크.
export async function findDeadControls(page) {
  return page.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms))
    const name = (e) => (e.getAttribute('aria-label') || e.textContent.trim().replace(/\s+/g, ' ') || e.outerHTML).slice(0, 40)
    const controls = [...document.querySelectorAll('button,a[href]')]
    const dead = []
    for (const e of controls) {
      if (!e.isConnected || e.offsetWidth === 0 || e.disabled || e.getAttribute('aria-disabled') === 'true') continue
      const href = e.getAttribute('href')
      if (href?.startsWith('#') && href.length > 1 && document.getElementById(href.slice(1))) continue
      // 다른 페이지로 가는 링크는 반응이 있는 것이다 (누르면 이 페이지를 떠난다)
      if (href !== null && !href.startsWith('#')) continue
      let changed = false
      const mark = () => (changed = true)
      const observers = [document.documentElement, ...[...document.querySelectorAll('*')].filter((n) => n.shadowRoot).map((n) => n.shadowRoot)].map((root) => {
        const o = new MutationObserver(mark)
        o.observe(root, { subtree: true, childList: true, attributes: true, characterData: true })
        return o
      })
      const before = { y: scrollY, x: scrollX, focus: document.activeElement, toasters: document.querySelectorAll('tobi-toaster').length }
      e.click()
      for (let i = 0; i < 6 && !changed; i++) await wait(40)
      observers.forEach((o) => o.disconnect())
      const responded = changed || scrollY !== before.y || scrollX !== before.x || document.activeElement !== before.focus || document.querySelectorAll('tobi-toaster').length !== before.toasters
      if (!responded) dead.push(name(e))
      // 다음 컨트롤을 누를 수 있게 떠 있는 것을 닫는다
      document.querySelectorAll('tobi-dialog[open]').forEach((d) => d.close())
      await wait(20)
    }
    return dead
  })
}
