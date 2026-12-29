// Renders every formula with KaTeX and reports any that fail.
import katex from 'katex';
import { readFileSync } from 'node:fs';
import { macros } from '../src/lib/macros.js';
const load = (f) => JSON.parse(readFileSync(new URL(`../static/data/${f}.json`, import.meta.url), 'utf8'));
const bad = [];
let n = 0;
const warnings = new Set();
const tex = (where, s) => {
	n++;
	try {
		katex.renderToString('\\displaystyle ' + s, { macros: { ...macros }, throwOnError: true, strict: (code, msg) => { warnings.add(`${code} ${where}: ${msg}`); return 'ignore'; } });
	} catch (e) {
		bad.push(`${where}: ${e.message}`);
	}
};
const mixed = (where, s) => s.split('$').forEach((p, i) => i % 2 && tex(where, p));
load('integrals').forEach((x, i) => {
	tex(`${i + 1} question`, x.q);
	if (x.t) mixed(`${i + 1} answer`, x.a);
	else tex(`${i + 1} answer`, x.a);
	if (x.c) mixed(`${i + 1} condition`, x.c);
});
for (const s of load('reference')) for (const g of s.groups) { mixed(g.title, g.title); g.f.forEach((f) => tex(g.title, f)); g.p?.forEach((p) => mixed(g.title, p)); }
console.log(`${n} formulas, ${bad.length} failed, ${warnings.size} warnings`);
bad.slice(0, 40).forEach((b) => console.log(b));
[...warnings].slice(0, 15).forEach((b) => console.log(b));
process.exit(bad.length ? 1 : 0);
