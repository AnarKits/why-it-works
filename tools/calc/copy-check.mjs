// Copies every skill's full tree out for Path of Building, loads that code again as anyone would, and prints the ones whose damage differs. Run: node tools/calc/copy-check.mjs [skills]
import { readFileSync } from 'fs'; const R=new URL('../../',import.meta.url).pathname, P=R+'site/static/calc/'; const { start, unpack } = await import(P+'engine.mjs');
const e = await start({ pack: await unpack(readFileSync(P+'engine.bin')), wasmBinary: readFileSync(P+'lua.wasm') }); const c = JSON.parse(readFileSync(R+'data/calc.json')); let n=0,bad=0;
const only=process.argv.slice(2);
for (const i of only.length?only:Object.keys(c)) { const x=c[i], L=x.job.levels[65]; try { e.job(x.job,65); if(x.far) e.ask({cmd:'distance',tenths:61}); const a=e.ask({cmd:'eval',sets:[x.sets.hard]})[0]; const t=Date.now(); const xml=e.ask({cmd:'save',set:x.sets.hard}).xml; const ms=Date.now()-t; const b=e.ask({cmd:'eval',sets:[x.sets.hard]})[0];
 const o=e.job({xml},'00').own; const r=e.ask({cmd:'eval',sets:[[]]})[0]; n++; const ok=Math.abs(a.d/b.d-1)<1e-9&&Math.abs(r.life/a.life-1)<1e-9&&Math.abs(r.d/a.d-1)<1e-6; if(!ok){bad++; console.log(i,'before',a.d,'after',b.d,'loaded',r.d,(r.d/a.d).toFixed(4),'life',a.life,r.life,o.ids.length,x.sets.hard.length,x.rate.kind,ms+'ms')} } catch(q){bad++;console.log(i,'FAIL',String(q).slice(0,200))} }
console.log(n,'bad',bad);
