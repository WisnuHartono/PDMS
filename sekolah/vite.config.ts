import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { pluginGelap } from './modeGelap'

// base './' agar hasil build bisa dibuka dari Electron (protokol app://) maupun di subfolder web server.
// SIMAS_SATU=1: satu berkas JS saja (untuk pratinjau yang digabung ke satu HTML).
export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: process.env.SIMAS_SATU ? { alias: [{ find: './wilayahData', replacement: new URL('./src/wilayahLuar.ts', import.meta.url).pathname }] } : undefined,
  css: { postcss: { plugins: [pluginGelap()] } },
  // Logo aplikasi ditanam di dalam JS supaya versi satu berkas (Google Script, APK) tetap menampilkannya.
  build: {
    assetsInlineLimit: (f: string) => f.endsWith('logo-aplikasi.webp') || undefined,
    ...(process.env.SIMAS_SATU ? { rollupOptions: { output: { inlineDynamicImports: true } } } : {}),
  },
  test: { environment: 'node' },
} as never)
