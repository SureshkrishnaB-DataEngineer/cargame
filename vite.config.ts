import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  // Keep original capitalized Public/ folder intact (case-sensitive on Linux/GitHub Pages).
  publicDir: 'Public',
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsDir: 'assets',
  },
});
