/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages serviert unter /GombFoci/
  base: process.env.GOMB_BASE ?? '/GombFoci/',
  build: { target: 'es2020' },
  define: { __APP_VERSION__: JSON.stringify(process.env.GITHUB_SHA?.slice(0, 7) ?? 'dev') },
  test: {
    include: ['src/**/*.test.ts'],
    coverage: { include: ['src/core/**'] },
  },
});
