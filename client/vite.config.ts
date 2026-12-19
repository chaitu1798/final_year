import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'YojanaSahayak AI — Government Scheme Eligibility Assistant',
        short_name: 'YojanaSahayak',
        description:
          'Central & Andhra Pradesh Government Scheme Eligibility Portal (కేంద్ర మరియు ఆంధ్రప్రదేశ్ ప్రభుత్వ సంక్షేమ పథకాల అర్హత సహాయకుడు)',
        theme_color: '#0F2942',
        background_color: '#FAF9F6',
        display: 'standalone',
        lang: 'en-IN',
        icons: [
          {
            src: '/favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        runtimeCaching: [
          {
            urlPattern: /\/api\/v1\/schemes/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'schemes-api-cache',
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 60 * 24 * 7, // 7 days
              },
              networkTimeoutSeconds: 5,
            },
          },
        ],
      },
    }),
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('react-dom') || id.includes('react-router-dom') || id.includes('/react/')) {
            return 'react-vendor';
          }
          if (id.includes('three')) {
            return 'three-vendor';
          }
          if (id.includes('vanta')) {
            return 'vanta-vendor';
          }
          if (id.includes('gsap') || id.includes('lenis')) {
            return 'animation-vendor';
          }
          if (id.includes('i18next')) {
            return 'i18n-vendor';
          }
          if (id.includes('lucide-react')) {
            return 'icons-vendor';
          }
          if (id.includes('tesseract.js')) {
            return 'ocr-vendor';
          }
        },
      },
    },
  },
});
