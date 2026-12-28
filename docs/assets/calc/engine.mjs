// Path of Building's engine in WebAssembly, for the calculator page's worker and for the tests in Node.
import make from './lua.mjs';

export async function unpack(bytes) { // engine.bin is gzipped, so that any plain web host sends it small
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}

export async function start({ pack, wasmBinary }) {
  const M = await make({ wasmBinary, print() {}, printErr() {} });
  const v = new DataView(pack.buffer, pack.byteOffset, pack.byteLength), d = new TextDecoder(), dirs = new Set();
  for (let p = 0; p < pack.byteLength;) { // [path's length, file's length, path, bytes], over and over
    const k = v.getUint32(p, true), n = v.getUint32(p + 4, true), name = d.decode(pack.subarray(p + 8, p + 8 + k)); p += 8 + k;
    const dir = name.slice(0, name.lastIndexOf('/'));
    if (dir && !dirs.has(dir)) { dirs.add(dir); M.FS.mkdirTree(dir); }
    M.FS.writeFile(name, pack.subarray(p, p + n), { canOwn: true }); p += n;
  }
  M.FS.chdir('/pob/src');
  const said = M.ccall('w_boot', 'string', ['string'], ['/lua/boot.lua']);
  if (said.startsWith('ERR')) throw Error(said);
  // the engine swallows its own faults and keeps the last figures: boot.lua turns them into errors, and so they arrive here
  const ask = q => { const r = M.ccall('w_ask', 'string', ['string'], [typeof q === 'string' ? q : JSON.stringify(q)]); if (!r || r.startsWith('ERR')) throw Error(r || 'no answer'); return JSON.parse(r); };
  return { ask, job: (job, level) => ask(`@${level} ${JSON.stringify(job)}`) };
}
