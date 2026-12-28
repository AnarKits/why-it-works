// The calculator runs here, off the page, so that the page never freezes. Each message: {id, job, level} or {id, ask}. Each answer: {id, r} or {id, error}.
import { start, unpack } from './engine.mjs';

async function get(url, say) {
  const r = await fetch(url); if (!r.ok) throw Error(url + ' ' + r.status);
  if (!say || !r.body) return new Uint8Array(await r.arrayBuffer());
  const all = +r.headers.get('content-length') || 0, parts = []; let n = 0;
  for (const read = r.body.getReader(); ;) { const { done, value } = await read.read(); if (done) break; parts.push(value); n += value.length; say(all ? Math.min(1, n / all) : 0); }
  const out = new Uint8Array(n); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out;
}

let engine;
const ready = (async () => {
  const [zipped, wasmBinary] = await Promise.all([get('engine.bin', share => postMessage({ share })), get('lua.wasm')]);
  engine = await start({ pack: await unpack(zipped), wasmBinary });
})();
ready.then(() => postMessage({ ready: true }), e => postMessage({ failed: String(e) }));
onmessage = async ({ data: m }) => {
  try { await ready; postMessage({ id: m.id, r: m.job ? engine.job(m.job, m.level) : engine.ask(m.ask) }); } catch (e) { postMessage({ id: m.id, error: String(e) }); }
};
