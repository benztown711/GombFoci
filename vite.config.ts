/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const base = process.env.GOMB_BASE ?? '/GombFoci/';

export default defineConfig({
  // GitHub Pages serviert unter /GombFoci/
  base,
  build: { target: 'es2020' },
  define: { __APP_VERSION__: JSON.stringify(process.env.GITHUB_SHA?.slice(0, 7) ?? 'dev') },
  plugins: [
    // plattform: App-Symbol und offline
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Gomb Foci',
        short_name: 'Gomb Foci',
        description: 'Ungarischer Knopf-Fußball für zwei Spieler an einem Gerät',
        lang: 'de',
        start_url: base,
        scope: base,
        display: 'fullscreen',
        orientation: 'any',
        background_color: '#7a4a2a',
        theme_color: '#7a4a2a',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,woff,woff2,png,svg}'] },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
    coverage: { include: ['src/core/**'] },
  },
});
