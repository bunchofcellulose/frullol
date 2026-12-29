import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ratingOf } from '../../src/lib/rating.js';

type Integral = { i: number; q: string; c?: string; s?: number[] };
type Papers = { papers: { bee: string; ed: string; round: string; n: number[] }[]; labels: { name: string }[] };

const data = (f: string) => JSON.parse(readFileSync(join(process.cwd(), 'static/data', f), 'utf8'));
const all: Integral[] = data('integrals.json');
const { papers, labels }: Papers = data('papers.json');
const numbers = new Map(all.map((x, k) => [x.i, k + 1]));

/** The integral a link points to, as in src/lib/data.ts: by its id, or by its number when there is no id. */
export function find(slug: string) {
	const m = /^(\d+)(?:-([0-9a-z]+))?$/.exec(slug);
	if (!m) return;
	const n = m[2] ? numbers.get(parseInt(m[2], 36)) : Number(m[1]);
	const x = n && all[n - 1];
	if (!x) return;
	const paper = papers.find((p) => p.n.includes(n));
	const source = paper ? [paper.bee, paper.ed, paper.round].filter(Boolean).join(', ') : x.s ? labels[x.s[0]].name : '';
	return { n, slug: `${n}-${x.i.toString(36)}`, rating: ratingOf(n, all.length), source, q: x.q, c: x.c };
}
