import path from 'path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Публичная web-версия для gru-pro.ru/trust-code/app/.
// Генератор тренера намеренно не входит в эту сборку.
export default defineConfig({
  base: '/trust-code/app/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/favicon.png', 'icons/apple-touch-icon.png', 'icons/emblem.png'],
      manifest: {
        name: 'Код доверия — библиотека консультационного мастерства',
        short_name: 'Код доверия',
        description: 'Самостоятельная система обучения косметологов: модели коммуникации, домашний уход и этичные рекомендации без давления.',
        lang: 'ru',
        start_url: '/trust-code/app/',
        scope: '/trust-code/app/',
        display: 'standalone',
        orientation: 'portrait-primary',
        background_color: '#100f0c',
        theme_color: '#100f0c',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['index.html', 'assets/**/*', 'icons/*', 'splash/*'],
        globIgnores: [],
        navigateFallback: null,
        skipWaiting: true,
        clientsClaim: true,
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'trust-code-pages',
              networkTimeoutSeconds: 3,
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 },
              plugins: [{
                // Даже самый первый визит оставляет precached index.html для офлайн-запуска.
                handlerDidError: async () => caches.match('/trust-code/app/index.html'),
              }],
            },
          },
        ],
      },
    }),
  ],
  build: {
    outDir: '/mnt/agents/work/gru-pro-landing/trust-code/app',
    emptyOutDir: true,
    rollupOptions: {
      input: { main: path.resolve(__dirname, 'index.html') },
    },
  },
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
})
