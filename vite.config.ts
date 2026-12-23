import { careerRoom } from './tools/career-room.mjs';
import { defineConfig } from 'vite';
// base './' so the build works from any GitHub Pages sub-path
export default defineConfig({
  base: './',
  plugins: [{ name: 'career-room', configureServer: (s) => { if (s.httpServer) careerRoom({ httpServer: s.httpServer }); }, configurePreviewServer: (s) => careerRoom({ httpServer: s.httpServer }) }],
  server: { port: 5188, strictPort: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 2000 },
});
