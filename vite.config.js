import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script',
      manifest: {
        name: 'ثبات - منصتك الذكية لحفظ القرآن',
        short_name: 'ثبات',
        description: 'منصة ذكية لمراجعة وتثبيت حفظ القرآن الكريم',
        theme_color: '#0f172a',
        background_color: '#0f172a',
        display: 'standalone',
        icons: [
          {
            src: '/ThabatLogo.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/ThabatLogo.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 15 * 1024 * 1024, // 15MB
        // Never precache the HTML shell: a cached shell is what pinned old
        // (and once broken) builds on returning visitors' screens.
        globPatterns: ['**/*.{js,css,ico,png,svg,woff,woff2}'],
        navigateFallback: null,
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        // Handles the tap on a reminder notification: without it a tap only
        // dismisses the bubble instead of opening the dashboard.
        importScripts: ['push-sw.js'],
      }
    })
  ],
  resolve: {
    alias: {
      'react-is': path.resolve(__dirname, 'node_modules', 'react-is'),
    },
  },
  optimizeDeps: {
    include: ['recharts', 'react-is'],
  },
  build: {
    chunkSizeWarningLimit: 2000, 
    rollupOptions: {
      output: {
        manualChunks: undefined,
      },
    },
  },
})