import { describe, expect, test } from 'bun:test';
import integrals from '../../static/data/integrals.json';
import papers from '../../static/data/papers.json';
import { chance, clock, pick, ratingOf, replay, RETRY_AFTER, START, TOTAL, type Attempt } from './rating';

const a = (n: number, ok: boolean): Attempt => ({ n, ok, at: 0 });

describe('data', () => {
	test('has every integral, and papers only point at real ones', () => {
		expect(integrals.length).toBe(TOTAL);
		for (const p of papers.papers) {
			expect(p.n.length).toBeGreaterThan(0);
			expect(p.n.length).toBeLessThanOrEqual(p.of);
			for (const n of p.n) expect(n >= 1 && n <= TOTAL).toBe(true);
		}
		for (const p of papers.papers as { min?: number; time?: string }[]) {
			expect(p.min === undefined).toBe(p.time === undefined);
			if (p.min !== undefined) expect(Number.isInteger(p.min) && p.min > 0 && p.min <= 600).toBe(true);
		}
		for (const i of integrals as { s?: number[] }[])
			for (const s of i.s ?? []) expect(papers.labels[s]).toBeDefined();
	});
});

describe('rating', () => {
	test('never falls as integrals get harder', () => {
		for (let n = 2; n <= TOTAL; n++) expect(ratingOf(n)).toBeGreaterThanOrEqual(ratingOf(n - 1));
	});
	test('spreads the hardest quarter more than any other', () => {
		const at = (share: number) => ratingOf(Math.max(1, Math.round(share * TOTAL)));
		const hardest = at(1) - at(0.75);
		expect(hardest).toBeGreaterThanOrEqual(1200);
		for (const q of [0, 0.25, 0.5]) expect(at(q + 0.25) - at(q)).toBeLessThan(hardest);
		expect(at(0)).toBeGreaterThanOrEqual(700);
		expect(at(1)).toBeLessThanOrEqual(3600);
	});
	test('is a multiple of 50', () => {
		for (let n = 1; n <= TOTAL; n++) expect(ratingOf(n) % 50).toBe(0);
	});
	test('only the first attempt is rated', () => {
		const once = replay([a(500, false)]);
		const again = replay([a(500, false), a(500, true)]);
		expect(again.rating).toBe(once.rating);
		expect(again.deltas[1]).toBe(0);
		expect(again.seen.get(500)).toMatchObject({ first: false, last: true, count: 2 });
	});
	test('early attempts move the rating more than later ones', () => {
		const log = Array.from({ length: 11 }, (_, i) => a(1000 + i, i % 2 === 0));
		const { deltas } = replay(log);
		expect(Math.abs(deltas[0])).toBeGreaterThan(100);
		expect(Math.abs(deltas[10])).toBeLessThanOrEqual(40);
	});
	test('deltas add up and never go below zero', () => {
		const log = Array.from({ length: 300 }, (_, i) => a(i + 1, false));
		const r = replay(log);
		expect(START + r.deltas.reduce((x, y) => x + y, 0)).toBe(r.rating);
		expect(r.rating).toBeGreaterThanOrEqual(0);
	});
	test('settles near the true level of a simulated solver', () => {
		let seed = 7;
		const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
		for (const level of [1000, 1600, 2300, 2900]) {
			const log: Attempt[] = [];
			for (let i = 0; i < 250; i++) {
				const n = pick(replay(log), TOTAL, log.length, [], rnd);
				log.push(a(n, rnd() < chance(level, ratingOf(n))));
			}
			const tail = replay(log).history.slice(-100).map((p) => p.rating);
			expect(Math.abs(tail.reduce((x, y) => x + y) / tail.length - level)).toBeLessThan(150);
		}
	});
});

describe('pick', () => {
	const settled = replay(Array.from({ length: 12 }, (_, i) => a(300 + i, i % 2 === 0)));
	test('gives new integrals with a 50 to 70% chance', () => {
		for (let i = 0; i < 500; i++) {
			const n = pick(settled, TOTAL, 12);
			expect(settled.seen.has(n)).toBe(false);
			const p = chance(settled.rating, ratingOf(n));
			expect(p).toBeGreaterThanOrEqual(0.499);
			expect(p).toBeLessThanOrEqual(0.701);
		}
	});
	test('avoids skipped integrals', () => {
		const first = pick(settled, TOTAL, 12, [], () => 0);
		expect(pick(settled, TOTAL, 12, [first], () => 0)).not.toBe(first);
	});
	test('brings failures back only after enough others', () => {
		const log = [a(5000, false), ...Array.from({ length: RETRY_AFTER - 1 }, (_, i) => a(300 + i, true))];
		expect(pick(replay(log), TOTAL, log.length, [], () => 0)).not.toBe(5000);
		log.push(a(900, true));
		expect(pick(replay(log), TOTAL, log.length, [], () => 0)).toBe(5000);
	});
	test('works at both ends and when everything has been tried', () => {
		const low = { ...replay([]), rating: 0, rated: 50 };
		const high = { ...replay([]), rating: 4000, rated: 50 };
		expect(ratingOf(pick(low, TOTAL, 50))).toBeLessThanOrEqual(ratingOf(1) + 50);
		expect(ratingOf(pick(high, TOTAL, 50))).toBeGreaterThanOrEqual(3000);
		const all = replay(Array.from({ length: TOTAL }, (_, i) => a(i + 1, true)));
		const n = pick(all, TOTAL, TOTAL);
		expect(n >= 1 && n <= TOTAL).toBe(true);
	});
});

test('clock', () => {
	expect(clock(0)).toBe('0:00');
	expect(clock(65999)).toBe('1:05');
	expect(clock(3725000)).toBe('1:02:05');
});
