import { engines, type Clip } from './clips';

const base = import.meta.env.BASE_URL, files = new Map<string, Promise<ArrayBuffer>>();
const read = async (path: string) => {
  const r = await fetch(base + path);
  if (!r.ok) throw new Error(path + ' ' + r.status);
  return r.arrayBuffer();
};
/** The bytes stay in memory, so a second race starts without a download. */
export async function decode(ctx: BaseAudioContext, path: string) {
  if (!files.has(path)) files.set(path, read(path).catch(() => read(path)));
  try { return await ctx.decodeAudioData((await files.get(path)!).slice(0)); } catch (e) { files.delete(path); throw e; }
}
/**
 * Cuts one clip out of a decoded file. Loop edges are whole samples at 32, 44.1 and 48 kHz. A loop is followed by a
 * run-out of itself in the file: its start is blended with that, so the codec leaves no step at the join.
 */
function cut(ctx: BaseAudioContext, all: AudioBuffer, from: number, length: number, loop: boolean) {
  const r = all.sampleRate / 300, a = Math.round(from * r), n = Math.round(length * r), b = ctx.createBuffer(1, n, all.sampleRate), x = all.getChannelData(0), y = b.getChannelData(0), blend = Math.round(r * 3);
  y.set(x.subarray(a, a + n));
  if (loop) for (let i = 0; i < blend; i++) y[i] += (x[a + n + i] - y[i]) * (1 - i / blend);
  return b;
}
export async function clips<K extends string>(ctx: BaseAudioContext, name: string, index: Record<K, Clip>) {
  const all = await decode(ctx, `career/audio/${name}.ogg`);
  return Object.fromEntries(Object.entries<Clip>(index).map(([k, [from, length, loop]]) => [k, cut(ctx, all, from, length, !!loop)])) as Record<K, AudioBuffer>;
}
export type Loops = { rev: number[]; a: AudioBuffer[]; b: AudioBuffer[] };
export async function loops(ctx: BaseAudioContext, k: number): Promise<Loops> {
  const all = await decode(ctx, `career/audio/engine${k}.ogg`), e = engines[k], of = (list: number[][]) => list.map(([from, length]) => cut(ctx, all, from, length, true));
  return { rev: e.rev, a: of(e.a), b: of(e.b) };
}
