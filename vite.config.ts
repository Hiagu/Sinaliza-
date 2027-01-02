/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Sinaliza — Zeladoria Urbana',
        short_name: 'Sinaliza',
        description: 'Relate problemas urbanos de forma anônima e acompanhe a solução.',
        lang: 'pt-BR',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#fff8f1',
        theme_color: '#34489e',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Filtro de fotos (TensorFlow e modelo): so baixa quando a pessoa chega a etapa da foto
        globIgnores: ['**/{core,model.min,mobilenet_v2,group1-shard1of1.min}-*.js'],
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            // Filtro de fotos: guardado depois do primeiro uso, para funcionar sem internet
            urlPattern: /\/assets\/(core|model\.min|mobilenet_v2|group1-shard1of1\.min)-.*\.js$/,
            handler: 'CacheFirst',
            options: { cacheName: 'filtro-fotos', expiration: { maxEntries: 8 } },
          },
          {
            // Tiles do OpenStreetMap: cache limitado para uso offline basico
            urlPattern: /^https:\/\/tile\.openstreetmap\.org\/.*/,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'osm-tiles',
              expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 7 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /\/storage\/v1\/object\/public\/.*/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'fotos-relatos',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  // Permite o tunel temporario para testar no celular (ver README)
  preview: { allowedHosts: ['.trycloudflare.com'] },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
