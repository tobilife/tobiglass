// 컨트롤 전역 파일은 유리 엔진을 다시 싣지 않는다: src/dom/glass와 src/core/spring을 window.TobiGlass를 읽는 얇은 파일로 바꾼다.
// 적힌 경로('../glass', '../dom/glass' …)가 아니라 풀린 파일로 가린다: 스킨이 '../glass'를 불러도 엔진이 새지 않는다
import { resolve } from 'node:path'

const SHIM = resolve('src/elements/from-global.ts')
const ENGINE = [resolve('src/dom/glass'), resolve('src/core/spring')]

/** @type {import('esbuild').Plugin} */
export const sharedEngine = {
  name: 'tobiglass-shared-engine',
  setup(build) {
    build.onResolve({ filter: /\/(glass|spring)$/ }, (args) => (ENGINE.includes(resolve(args.resolveDir, args.path)) ? { path: SHIM } : undefined))
  },
}
