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
    },
    format: ['esm'],
    target: 'es2022',
    dts: true,
    clean: true,
    splitting: true,
    treeshake: true,
    external: ['react'],
    // Tailwind v4 용 CSS 는 그대로 복사한다
    onSuccess: `node -e "require('fs').copyFileSync('src/tailwind/tailwind.css','dist/tailwind.css')"`,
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
