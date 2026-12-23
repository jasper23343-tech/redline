// node work/career/turn.mjs <label> <command...>  Waits for one of 2 slots, then runs the command.
// Use it for every Blender run and every scripted browser, so the computer does not run out of memory.
import { mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
const [label, ...cmd] = process.argv.slice(2), base = 'work/career/slots';
mkdirSync(base, { recursive: true });
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
let slot;
while (!slot) {
  for (const n of [1, 2]) {
    const dir = `${base}/${n}`;
    try { mkdirSync(dir); writeFileSync(dir + '/pid', String(process.pid)); slot = dir; break; } catch {
      try { if (!alive(Number(readFileSync(dir + '/pid', 'utf8')))) rmSync(dir, { recursive: true, force: true }); } catch { /* being created */ }
    }
  }
  if (!slot) await new Promise((r) => setTimeout(r, 700));
}
const free = () => rmSync(slot, { recursive: true, force: true });
const p = spawn(cmd[0], cmd.slice(1), { stdio: 'inherit' });
const timer = setTimeout(() => p.kill(), 200000);
p.on('error', (e) => { console.error(label, e.message); clearTimeout(timer); free(); process.exit(1); });
p.on('close', (code) => { clearTimeout(timer); free(); process.exit(code ?? 1); });
