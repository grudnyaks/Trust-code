import path from 'path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Отдельный офлайн-инструмент тренера: без PWA, сервера и внешних assets.
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  build: {
    outDir: 'standalone-generator',
    emptyOutDir: true,
    assetsInlineLimit: 100_000_000,
    chunkSizeWarningLimit: 2_500,
    rollupOptions: {
      input: path.resolve(__dirname, 'generator.html'),
    },
  },
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
})
