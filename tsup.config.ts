import { defineConfig } from 'tsup'

export default defineConfig([
  {
    entry: {
      index: 'src/index.ts',
      auto: 'src/auto.ts',
      elements: 'src/elements/index.ts',
      react: 'src/react/index.ts',
    },
    format: ['esm'],
    target: 'es2022',
    dts: true,
    clean: true,
    splitting: true,
    treeshake: true,
    external: ['react'],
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
])
