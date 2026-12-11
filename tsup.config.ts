import { defineConfig } from 'tsup'

export default defineConfig([
  {
    entry: {
      index: 'src/index.ts',
      auto: 'src/auto.ts',
      elements: 'src/elements/index.ts',
      react: 'src/react/index.ts',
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
    external: ['react'],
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
