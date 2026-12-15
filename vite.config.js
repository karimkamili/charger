import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // works on GitHub Pages under /<repo>/
  server: { host: true, port: 5173, watch: { ignored: ['**/*__stylized*/**', '**/scene.bin'] } },
  build: { target: 'es2020', assetsInlineLimit: 0, chunkSizeWarningLimit: 1200 },
});
