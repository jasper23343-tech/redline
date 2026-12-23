// Run with node tools/test-career.mjs. Deterministic accelerated full-season regression.
import { rolldown } from 'rolldown';
import { mkdir } from 'node:fs/promises';
await mkdir('work/career', { recursive: true });
const bundle = await rolldown({ input: 'tools/career-test.ts', platform: 'node', external: ['three'] });
await bundle.write({ file: 'work/career/suite.mjs', format: 'es' });
await bundle.close();
await import('../work/career/suite.mjs');
