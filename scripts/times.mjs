// Writes the competitions' own time limits into papers.json: `min` for the whole paper, `time` in words.
// Papers without a rule here have no published limit that could be found.
import { readFileSync, writeFileSync } from 'node:fs';
const file = new URL('../static/data/papers.json', import.meta.url);
const data = JSON.parse(readFileSync(file, 'utf8'));

const total = (min) => () => ({ min, time: `${min} minutes` });
const each = (m) => (p) => ({ min: Math.ceil(m * p.n.length), time: `${m} minute${m === 1 ? '' : 's'} per integral` });
const mixed = (min, lo, hi) => () => ({ min, time: `${lo} to ${hi} minutes per integral, depending on the round` });
const late = (p) => +p.ed >= 2024;

/** bee, edition, round, time; the first match counts */
const rules = [
	['MIT', /201\d|202\d/, /^Qualifying/, total(20)],
	['MIT', /./, /^Regular season$/, each(2)],
	['MIT', /./, /^Quarterfinals$/, (p) => each(late(p) ? 3 : 2)(p)],
	['MIT', /./, /^Semifinals$/, (p) => each(late(p) ? 4 : 3)(p)],
	['MIT', /./, /lightning/, each(1)],
	['MIT', /./, /^Finals/, (p) => each(late(p) ? 5 : 4)(p)],

	['HMMT', /2022|2023|2024|2025|2026/, /^Qualifiers$/, total(30)],
	['HMMT', /./, /^Finals$/, each(2)],

	['UC Berkeley', /202[012]/, /^Brackets$/, mixed(144, 3, 4)],
	['UC Berkeley', /202[35]/, /^Brackets$/, mixed(288, 3, 4)],
	['UC Berkeley', /2024/, /^Brackets$/, mixed(144, 3, 4)],
	['UC Berkeley', /./, /^Finals/, each(5)],

	['Caltech Math Meet', /2026/, /^Qualifying/, total(10)],
	['Caltech Math Meet', /2026/, /^Rounds$/, each(2)],
	['Columbia', /./, /./, total(60)],
	// Rounds 1 and 2 (16 integrals) at 2 minutes, the other 31 at 5.
	['CMI', /./, /^Rounds$/, mixed(187, 2, 5)],
	['CMIMC', /2025/, /./, total(50)],
	['Stanford Math Tournament (SMT)', /2022/, /./, mixed(44, 2, 5)],
	['Stanford Math Tournament (SMT)', /2023/, /^Qualifiers$/, each(1)],
	['Stanford Math Tournament (SMT)', /2023/, /^Regular/, each(2)],
	['Stanford Math Tournament (SMT)', /2023/, /^Semifinals$/, each(3)],
	['Stanford Math Tournament (SMT)', /2023/, /^Finals$/, each(5)],
	['ICMT', /./, /^Bracket round$/, each(2)],
	['ICMT', /./, /^(Quarterfinals|Semifinals|Third place match)$/, each(3)],
	['ICMT', /./, /^Finals$/, each(5)],
	['IIIT Hyderabad', /./, /./, total(45)],

	['University of Scranton', /./, /round one$/, each(2)],
	['University of Scranton', /./, /finals$|round two$/, each(2.5)],
	['Swinburne', /2018|2019|2023/, /./, total(60)],
	['Swinburne', /2022/, /./, total(45)],
	['Swinburne', /2024|2025|2026/, /./, total(50)],

	['UPC', /./, /^First round$/, total(45)],
	['UPC', /./, /^(Quarterfinals|Semifinals)$/, each(4)],
	['UPC', /./, /^Finals$/, (p) => ({ min: Math.ceil((p.n.length * 20) / 3), time: '20 minutes for every three integrals' })],

	['University of Florida', /2012/, /^Qualifying test I$/, total(30)],
	['University of Florida', /2012/, /^Qualifying test II$/, total(60)],
	['University of Florida', /2025/, /./, total(60)],
	['University of Wisconsin', /2004|2005|2012/, /./, total(60)],

	['UK University', /./, /^(Round 1|Online round)$/, total(120)],
	['UK University', /2024|2025/, /^Round 2 relay/, total(45)],
	['UK University', /2021|2024|2025/, /^Round 2( group, SG paper)?$/, total(60)],
	['UK University', /./, /chainlink$/, total(120)],
	['UK University', /./, /dichotomy$/, total(80)],

	['Tel Aviv University', /./, /^Qualifying round$/, total(30)],
	['Tel Aviv University', /./, /^Group stage$/, each(3)],
	['Tel Aviv University', /./, /^Final$/, mixed(18, 3, 5)],
	['Integration Bee question booklet by Daya Singh', /^$/, /./, total(150)],
	['Trento', /./, /./, total(180)]
];

const used = new Set();
for (const p of data.papers) {
	delete p.min;
	delete p.time;
	const i = rules.findIndex(([b, e, r]) => b === p.bee && e.test(p.ed) && r.test(p.round));
	if (i < 0) continue;
	used.add(i);
	Object.assign(p, rules[i][3](p));
}
writeFileSync(file, JSON.stringify(data));
rules.forEach((r, i) => used.has(i) || console.log('unused rule', r.slice(0, 3)));
console.log(data.papers.filter((p) => p.min).length, 'of', data.papers.length, 'papers have a time');
