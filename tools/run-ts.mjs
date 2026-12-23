// Bundle a TypeScript tool and run it: node tools/run-ts.mjs tools/file.ts [args]. Each run has its own output file.
import { rolldown } from 'rolldown';
import { mkdir, rm } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
await mkdir('work/career/run', { recursive: true });
const out = path.resolve('work/career/run', path.basename(process.argv[2], '.ts') + '-' + process.pid + '.mjs');
const bundle = await rolldown({ input: process.argv[2], platform: 'node', external: ['three'], logLevel: 'silent' });
await bundle.write({ file: out, format: 'es', codeSplitting: false });
await bundle.close();
try { await import(pathToFileURL(out).href); } finally { await rm(out, { force: true }); }
