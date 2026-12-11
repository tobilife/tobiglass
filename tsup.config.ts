import { defineConfig } from 'tsup'

export default defineConfig([
  {
    entry: {
      index: 'src/index.ts',
      auto: 'src/auto.ts',
      elements: 'src/elements/index.ts',
      react: 'src/react/index.ts',
      // 컴포넌트 하나에 진입점 하나: 쓰지 않는 컴포넌트의 UI SDK 모듈은 불러오지 않는다 (React 19+)
      'react/switch': 'src/react/switch.tsx',
      'react/slider': 'src/react/slider.tsx',
      'react/checkbox': 'src/react/checkbox.tsx',
      'react/segmented-control': 'src/react/segmented-control.tsx',
      'react/button': 'src/react/button.tsx',
      'react/toggle': 'src/react/toggle.tsx',
      'react/badge': 'src/react/badge.tsx',
      'react/card': 'src/react/card.tsx',
      'react/field': 'src/react/field.tsx',
      'react/input': 'src/react/input.tsx',
      'react/textarea': 'src/react/textarea.tsx',
      'react/radio-group': 'src/react/radio-group.tsx',
      'react/accordion': 'src/react/accordion.tsx',
      'react/dialog': 'src/react/dialog.tsx',
      'react/drawer': 'src/react/drawer.tsx',
      'react/toast': 'src/react/toast.tsx',
      'react/select': 'src/react/select.tsx',
      'react/tag-input': 'src/react/tag-input.tsx',
      'react/stepper': 'src/react/stepper.tsx',
      'react/kbd': 'src/react/kbd.tsx',
      'react/menu': 'src/react/menu.tsx',
      'react/popover': 'src/react/popover.tsx',
      'react/progress': 'src/react/progress.tsx',
      'react/tabs': 'src/react/tabs.tsx',
      'react/tooltip': 'src/react/tooltip.tsx',
      'react/combobox': 'src/react/combobox.tsx',
      'react/date-picker': 'src/react/date-picker.tsx',
      'react/carousel': 'src/react/carousel.tsx',
      tailwind: 'src/tailwind/plugin.ts',
      icons: 'src/icons/index.ts',
      // 타입만 쓰는 진입점: <tobi-*> 태그를 React JSX에 선언한다
      'elements-jsx': 'src/elements/jsx.ts',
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
