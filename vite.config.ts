import { clubServer } from './tools/club.mjs';
import { defineConfig } from 'vite';
// base './' so the build works from any GitHub Pages sub-path
export default defineConfig({
  base: './',
  plugins: [{name:'apex-club',configureServer:clubServer,configurePreviewServer:clubServer}],
  server: { port: 5188, strictPort: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 2000 },
});
