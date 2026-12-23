import { build } from 'vite';
await build({ configFile: false, root: '.', base: './', publicDir: false, logLevel: 'warn', cacheDir: 'work/career/online/.vite', build: { target: 'es2022', outDir: 'work/career/out/online/dist', emptyOutDir: true, chunkSizeWarningLimit: 9999, rollupOptions: { input: ['work/career/online/page.html', 'index.html'] } } });
