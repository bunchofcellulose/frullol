/** Rating arithmetic. No browser or data dependencies, so it can be tested on its own. */

export type Attempt = {
	/** number in the order of difficulty, from 1 */
	n: number;
	ok: boolean;
	/** time taken in ms, when it was timed */
	ms?: number;
	at: number;
};

/** Number of integrals. */
export const TOTAL = 7530;
export const START = 1200;
/** The user's own rating moves faster over this many integrals. */
export const SETTLING = 10;
const K_SETTLING = 240;
const K = 40;

const MIDDLE = 1736;
const SPREAD = 300;
const EASY_END = 300;
const HARD_END = 30;
/**
 * An integral's rating, to the nearest 50, from its place in the order of difficulty. It is the log of
 * how many are easier over how many are harder, so ratings are close together in the middle, where most
 * integrals are alike, and far apart at the hard end. The two added numbers keep the ends finite.
 */
export const ratingOf = (n: number, total = TOTAL) =>
	Math.round((MIDDLE + SPREAD * Math.log((n + EASY_END) / (total + HARD_END - n))) / 50) * 50;

export const chance = (user: number, integral: number) =>
	1 / (1 + 10 ** ((integral - user) / 400));

export type Seen = { first: boolean; last: boolean; lastIndex: number; count: number };
export type Point = { n: number; rating: number; delta: number; at: number; ok: boolean };
export type Record_ = {
	rating: number;
	rated: number;
	/** change made by each attempt in the log; 0 for repeats */
	deltas: number[];
	history: Point[];
	seen: Map<number, Seen>;
};

/** Works out everything from the list of attempts. Only the first attempt at an integral is rated. */
export function replay(log: Attempt[]): Record_ {
	let rating = START;
	const deltas: number[] = [];
	const history: Point[] = [];
	const seen = new Map<number, Seen>();
	log.forEach((a, i) => {
		const s = seen.get(a.n);
		if (s) {
			s.last = a.ok;
			s.lastIndex = i;
			s.count++;
			deltas.push(0);
			return;
		}
		const k = history.length < SETTLING ? K_SETTLING : K;
		const before = Math.round(rating);
		rating = Math.max(0, rating + k * ((a.ok ? 1 : 0) - chance(rating, ratingOf(a.n))));
		const delta = Math.round(rating) - before;
		deltas.push(delta);
		history.push({ n: a.n, rating: Math.round(rating), delta, at: a.at, ok: a.ok });
		seen.set(a.n, { first: a.ok, last: a.ok, lastIndex: i, count: 1 });
	});
	return { rating: Math.round(rating), rated: history.length, deltas, history, seen };
}

/** Failed integrals come back once this many others have been attempted. */
export const RETRY_AFTER = 20;
const RETRY_SHARE = 0.2;
const MIN_CHOICES = 20;

/** Next integral: usually a new one the user has a 50 to 70% chance of solving, sometimes an old failure. */
export function pick(
	r: Record_,
	total: number,
	logLength: number,
	avoid: Iterable<number> = [],
	random: () => number = Math.random
): number {
	const skip = new Set(avoid);
	const choose = (a: number[]) => a[Math.min(a.length - 1, Math.floor(random() * a.length))];

	const due: number[] = [];
	for (const [n, s] of r.seen)
		if (!s.last && logLength - 1 - s.lastIndex >= RETRY_AFTER && !skip.has(n)) due.push(n);
	if (due.length && random() < RETRY_SHARE) return choose(due);

	const settling = r.rated < SETTLING;
	const below = settling ? 60 : 147;
	const above = settling ? 60 : 0;
	const fresh: number[] = [];
	for (let n = 1; n <= total; n++) if (!r.seen.has(n) && !skip.has(n)) fresh.push(n);
	if (!fresh.length) {
		if (due.length) return choose(due);
		return Math.min(total, 1 + Math.floor(random() * total));
	}
	const want = Math.min(MIN_CHOICES, fresh.length);
	for (let extra = 0; ; extra += 25) {
		const lo = r.rating - below - extra;
		const hi = r.rating + above + extra;
		const near = fresh.filter((n) => ratingOf(n) >= lo && ratingOf(n) <= hi);
		if (near.length >= want) return choose(near);
	}
}

export function clock(ms: number): string {
	const s = Math.max(0, Math.floor(ms / 1000));
	const h = Math.floor(s / 3600);
	const m = Math.floor(s / 60) % 60;
	const two = (x: number) => String(x).padStart(2, '0');
	return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}
