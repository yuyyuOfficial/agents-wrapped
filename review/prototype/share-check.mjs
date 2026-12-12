// Policy check: a quote may be shared only if nothing in it had to be hidden.
import { quote } from './redact.mjs';
const src = await import('node:fs').then((fs) => fs.readFileSync('./check.mjs', 'utf8'));
const POOL = eval('(' + /const POOL = (\{[\s\S]*?\n\});/.exec(src)[1] + ')');
const T = eval(/const T = (\[[\s\S]*?\n\]);/.exec(src)[1]);
let seed = 3; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const fill = (t, k) => t.replace(/\{(\w+)\}/g, (_, key) => POOL[key][(Math.floor(rnd() * 97) + k) % POOL[key].length]);
let varies = 0, shared = new Set();
for (const t of T) {
  const outs = new Set();
  for (let k = 0; k < 40; k++) { const q = quote(fill(t, k)); const s = q && q.masks === 0 ? q.masked : null; outs.add(s); if (s) shared.add(s); }
  if (outs.size > 1) { varies++; console.log('VARIES', t, [...outs]); }
}
console.log('shareable quotes:', [...shared]);
console.log(`templates ${T.length}, fills ${T.length * 40}, shareable outputs that depend on a private value: ${varies}`);
