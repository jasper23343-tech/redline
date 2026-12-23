// Run with node tools/test-career.mjs. Deterministic accelerated full-season regression.
import { rolldown } from 'rolldown';
import { mkdir } from 'node:fs/promises';
await mkdir('work/career', { recursive: true });
const bundle = await rolldown({ input: 'work/driving-only.ts', platform: 'node', external: ['three'] });
await bundle.write({ file: 'work/career/driving.mjs', format: 'es' });
await bundle.close();
await import('../work/career/driving.mjs');
