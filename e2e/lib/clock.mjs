/**
 * 움직임이 멈춘 듯할 때 문서 시계가 흐르는지 잰다.
 * 문서 타임라인과 rAF가 반 초 동안 얼마나 나아갔는지, 창이 보이고 초점을 가졌는지 돌려준다.
 */
export const clockProbe = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        const t0 = document.timeline.currentTime
        const p0 = performance.now()
        let frames = 0
        const tick = () => {
          frames++
          raf = requestAnimationFrame(tick)
        }
        let raf = requestAnimationFrame(tick)
        setTimeout(() => {
          cancelAnimationFrame(raf)
          resolve({
            timeline: Math.round(document.timeline.currentTime - t0),
            wall: Math.round(performance.now() - p0),
            frames,
            visibility: document.visibilityState,
            focused: document.hasFocus(),
            animations: document.getAnimations().map((a) => `${a.transitionProperty ?? a.animationName}:${a.playState}:${Math.round(a.currentTime ?? -1)}`),
          })
        }, 500)
      }),
  )
