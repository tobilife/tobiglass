import os from 'node:os'

/** 반 초 동안 문서 타임라인과 rAF가 얼마나 나아갔는지, 창이 보이고 초점을 가졌는지 잰다 */
const probe = (page) =>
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

/**
 * 움직임이 멈춘 듯할 때 문서 시계가 흐르는지 잰다.
 * 그대로 한 번, 포인터를 움직인 뒤 한 번, 화면을 찍은 뒤 한 번 재서
 * 어떤 자극에 그리기가 다시 도는지와 그때 기계의 부하를 남긴다.
 */
export const clockProbe = async (page) => {
  const still = await probe(page)
  await page.mouse.move(1, 1)
  const afterPointer = await probe(page)
  await page.screenshot().catch(() => null)
  const afterShot = await probe(page)
  return { still, afterPointer, afterShot, load: os.loadavg().map((n) => n.toFixed(1)), cpus: os.availableParallelism() }
}
