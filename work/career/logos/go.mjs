// One queue turn: node work/career/turn.mjs logos node work/career/logos/go.mjs <out> [names]
import { spawnSync } from 'node:child_process';
for (const a of [['tools/logos.mjs'], ['work/career/logos/sheet.cjs', ...process.argv.slice(2)]]) spawnSync(process.execPath, a, { stdio: 'inherit' });
