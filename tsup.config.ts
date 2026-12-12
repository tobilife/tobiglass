import { resolve } from 'node:path'

import type { Plugin } from 'esbuild'
import { defineConfig } from 'tsup'

import { COMPONENTS } from './scripts/components.mjs'

// 늦게 붙는 컨트롤: 전역 번들 옆의 tobiglass.controls.global.js, 모듈 빌드의 tobiglass/elements/<이름>
const CONTROLS = ['radio-group', 'listbox', 'disclosure']

// 컨트롤 전역 파일은 유리 엔진을 다시 싣지 않는다: src/dom/glass와 src/core/spring을 window.TobiGlass를 읽는 얇은 파일로 바꾼다.
// 적힌 경로('../glass', '../dom/glass' …)가 아니라 풀린 파일로 가린다: 스킨이 '../glass'를 불러도 엔진이 새지 않는다
const SHIM = resolve('src/elements/from-global.ts')
const ENGINE = [resolve('src/dom/glass'), resolve('src/core/spring')]
const sharedEngine: Plugin = {
  name: 'tobiglass-shared-engine',
  setup(build) {
    build.onResolve({ filter: /\/(glass|spring)$/ }, (args) => (ENGINE.includes(resolve(args.resolveDir, args.path)) ? { path: SHIM } : undefined))
  },
}

export default defineConfig([
  {
    entry: {
      index: 'src/index.ts',
      auto: 'src/auto.ts',
      elements: 'src/elements/index.ts',
      react: 'src/react/index.ts',
      // 컴포넌트 하나에 진입점 하나: 쓰지 않는 컴포넌트의 UI SDK 모듈은 불러오지 않는다 (React 19+). 목록은 scripts/components.mjs
      ...Object.fromEntries(COMPONENTS.map((c) => [`react/${c.name}`, `src/react/${c.name}.tsx`])),
      tailwind: 'src/tailwind/plugin.ts',
      icons: 'src/icons/index.ts',
      // 타입만 쓰는 진입점: <tobi-*> 태그를 React JSX에 선언한다
      'elements-jsx': 'src/elements/jsx.ts',
      // 컨트롤 하나만 정의하는 진입점 (tobiglass/elements는 모두 정의한다)
      // 정의는 define-<이름>.ts가 한다: 진입 파일에 남아야 package.json의 sideEffects가 지킨다 (요소 파일은 공유 청크로 간다)
      ...Object.fromEntries(CONTROLS.map((name) => [`elements/${name}`, `src/elements/define-${name}.ts`])),
    },
    format: ['esm'],
    target: 'es2022',
    dts: true,
    clean: true,
    splitting: true,
    treeshake: true,
    // React와 UI SDK는 쓰는 쪽의 것을 쓴다 (react/jsx-runtime, @ui-sdk/react/switch 같은 하위 경로 포함)
    external: [/^react($|\/)/, /^react-dom($|\/)/, /^@ui-sdk\//],
    // WebGL 경로는 동적 import로 따로 나뉜 청크다 (src/dom/webgl.ts)
    define: { __TOBIGLASS_GLOBAL__: 'false' },
    // Tailwind v4 CSS 복사와 React 진입점의 "use client" (scripts/after-build.mjs)
    onSuccess: 'node scripts/after-build.mjs',
  },
  {
    // 단일 HTML / CDN 용 전역 번들: window.TobiGlass
    entry: { 'tobiglass.global': 'src/global.ts' },
    format: ['iife'],
    globalName: 'TobiGlass',
    target: 'es2020',
    minify: true,
    // WebGL 경로는 옆의 tobiglass.webgl.global.js를 스크립트로 붙여 불러온다: 이 파일에 넣지 않는다
    define: { __TOBIGLASS_GLOBAL__: 'true' },
    // V8 컴파일 힌트 (Chrome 136+, v8.dev/blog/explicit-compile-hints): 이 번들의 함수는 첫 유리를 붙일 때 거의 다 불린다.
    // 읽는 동안 백그라운드 스레드에서 미리 컴파일해, 첫 attachGlass가 메인 스레드에서 함수마다 지연 컴파일하지 않게 한다
    banner: { js: '//# allFunctionsCalledOnLoad' },
    outExtension: () => ({ js: '.js' }),
  },
  {
    // 늦게 붙는 컨트롤(라디오 묶음, 목록, 펼침): 전역 번들이 페이지에서 그 태그를 보면 옆에서 불러온다 (src/elements/load.ts). window.TobiGlassControls
    // 유리 엔진은 전역 번들의 것을 쓴다 (sharedEngine). 예산은 scripts/size.mjs
    entry: { 'tobiglass.controls.global': 'src/elements/controls.ts' },
    format: ['iife'],
    globalName: 'TobiGlassControls',
    target: 'es2020',
    minify: true,
    esbuildPlugins: [sharedEngine],
    outExtension: () => ({ js: '.js' }),
  },
  {
    // Safari·Firefox용 WebGL 굴절 경로: 전역 번들이 필요할 때만 붙인다. window.TobiGlassWebGL
    entry: { 'tobiglass.webgl.global': 'src/webgl/index.ts' },
    format: ['iife'],
    globalName: 'TobiGlassWebGL',
    target: 'es2020',
    minify: true,
    outExtension: () => ({ js: '.js' }),
  },
  {
    // 아이콘 전부 (약 115 kB gzip): window.TobiGlassIcons, <tobi-icon> 정의
    entry: { 'tobiglass-icons.global': 'src/icons/global.ts' },
    format: ['iife'],
    globalName: 'TobiGlassIcons',
    target: 'es2020',
    minify: true,
    outExtension: () => ({ js: '.js' }),
  },
])
