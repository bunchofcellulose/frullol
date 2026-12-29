import { browser } from '$app/environment';
import { idOf, numberOf } from './data';
import { pick, replay, TOTAL, type Attempt } from './rating';
import { applyTheme, themes } from './themes';

export type MockResult = {
	at: number;
	name: string;
	paper?: string;
	items: { n: number; ok: boolean | null }[];
	ms: number;
};
export type Mock = {
	name: string;
	paper?: string;
	n: number[];
	i: number;
	start: number;
	end: number;
	/** set once the user finishes or time runs out */
	stopped?: number;
	/** time spent on each question */
	ms: number[];
	marks: (boolean | null)[];
};
/** What is stored and exported. There, integrals go by their ids, everywhere else by their numbers. */
type Saved = {
	v: 1;
	log: Attempt[];
	saved: number[];
	mocks: MockResult[];
	theme: string;
	showTimer: boolean;
	showKeys: boolean;
	cur: number | null;
	skipped: number[];
	mock: Mock | null;
};

const KEY = 'frullol';
const MAX_SKIPPED = 100;
const isNumber = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isEntry = (x: unknown) => numberOf(x) !== undefined;
const toNumber = (id: unknown) => numberOf(id) as number;
const list = (x: unknown): any[] => (Array.isArray(x) ? x : []);
const isMark = (x: unknown) => x === null || typeof x === 'boolean';

/** Keeps the well-formed parts of whatever was stored or imported, and turns ids into numbers. */
export function clean(x: any): Saved {
	const m = x?.mock;
	const mockOk =
		m &&
		typeof m.name === 'string' &&
		list(m.n).length > 0 &&
		m.n.every(isEntry) &&
		isNumber(m.start) &&
		isNumber(m.end) &&
		Number.isInteger(m.i) &&
		m.i >= 0 &&
		m.i < m.n.length &&
		list(m.ms).length === m.n.length &&
		m.ms.every(isNumber) &&
		list(m.marks).length === m.n.length &&
		m.marks.every(isMark);
	return {
		v: 1,
		log: list(x?.log)
			.filter((a) => a && isEntry(a.n) && typeof a.ok === 'boolean' && isNumber(a.at))
			.map((a) => ({ n: toNumber(a.n), ok: a.ok, at: a.at, ...(isNumber(a.ms) ? { ms: a.ms } : {}) })),
		saved: [...new Set(list(x?.saved).filter(isEntry).map(toNumber))],
		mocks: list(x?.mocks)
			.filter(
				(r) =>
					r &&
					isNumber(r.at) &&
					typeof r.name === 'string' &&
					isNumber(r.ms) &&
					Array.isArray(r.items) &&
					r.items.every((i: any) => i && isEntry(i.n) && isMark(i.ok))
			)
			.map((r) => ({ ...r, items: r.items.map((i: any) => ({ ...i, n: toNumber(i.n) })) })),
		theme: themes.some(([id]) => id === x?.theme) ? x.theme : 'auto',
		showTimer: x?.showTimer !== false,
		showKeys: x?.showKeys !== false,
		cur: numberOf(x?.cur) ?? null,
		skipped: list(x?.skipped).filter(isEntry).map(toNumber).slice(-MAX_SKIPPED),
		mock: mockOk ? { ...m, n: m.n.map(toNumber) } : null
	};
}

type Action = { n: number; kind: 'solved' | 'failed' | 'skipped'; delta: number; rated: boolean };

class Store {
	log = $state.raw<Attempt[]>([]);
	saved = $state.raw<number[]>([]);
	mocks = $state.raw<MockResult[]>([]);
	theme = $state('auto');
	showTimer = $state(true);
	/** the strip of keyboard shortcuts */
	showKeys = $state(true);
	mock = $state.raw<Mock | null>(null);
	/** false when the browser refused to store the data */
	stored = $state(true);

	/** practice card */
	cur = $state<number | null>(null);
	started = $state(0);
	stopped = $state<number | null>(null);
	shown = $state(false);
	skipped: number[] = [];
	actions = $state.raw<Action[]>([]);

	private started_ = false;
	record = $derived(replay(this.log));
	savedSet = $derived(new Set(this.saved));

	/** Reads what is stored. Called once, when the integrals have loaded. */
	init() {
		if (!browser || this.started_) return;
		this.started_ = true;
		this.read(localStorage.getItem(KEY));
		// Keep tabs in step, so one does not overwrite what another has saved.
		window.addEventListener('storage', (e) => {
			if (e.key !== KEY) return;
			this.read(e.newValue);
			this.actions = [];
			applyTheme(this.theme);
		});
	}

	private read(text: string | null) {
		let x: unknown = null;
		try {
			x = JSON.parse(text ?? 'null');
		} catch {
			// Unreadable data is treated as none.
		}
		this.set(clean(x));
	}

	private set(s: Saved) {
		this.log = s.log;
		this.saved = s.saved;
		this.mocks = s.mocks;
		this.theme = s.theme;
		this.showTimer = s.showTimer;
		this.showKeys = s.showKeys;
		this.skipped = s.skipped;
		this.mock = s.mock;
		if (s.cur !== this.cur) this.show(s.cur);
	}

	private snapshot(): Saved {
		return {
			v: 1,
			log: this.log.map((a) => ({ ...a, n: idOf(a.n) })),
			saved: this.saved.map(idOf),
			mocks: this.mocks.map((r) => ({ ...r, items: r.items.map((i) => ({ ...i, n: idOf(i.n) })) })),
			theme: this.theme,
			showTimer: this.showTimer,
			showKeys: this.showKeys,
			cur: this.cur && idOf(this.cur),
			skipped: this.skipped.map(idOf),
			mock: this.mock && { ...this.mock, n: this.mock.n.map(idOf) }
		};
	}

	save() {
		try {
			localStorage.setItem(KEY, JSON.stringify(this.snapshot()));
			this.stored = true;
		} catch {
			this.stored = false;
		}
	}

	// Practice

	private show(n: number | null) {
		this.cur = n;
		this.started = Date.now();
		this.stopped = null;
		this.shown = false;
	}

	/** Makes sure there is an integral on the card. */
	ready() {
		if (this.cur) {
			if (!this.started) this.started = Date.now();
			return;
		}
		this.next();
	}

	private next() {
		const avoid = this.cur ? [...this.skipped, this.cur] : this.skipped;
		this.show(pick(this.record, TOTAL, this.log.length, avoid));
		this.save();
	}

	reveal() {
		this.shown = !this.shown;
		if (this.shown) this.stopped ??= Date.now();
	}

	mark(ok: boolean) {
		const n = this.cur;
		if (!n) return;
		const rated = !this.record.seen.has(n);
		const now = Date.now();
		this.log = [...this.log, { n, ok, ms: (this.stopped ?? now) - this.started, at: now }];
		const delta = this.record.deltas.at(-1) ?? 0;
		this.actions = [...this.actions, { n, kind: ok ? 'solved' : 'failed', delta, rated }];
		this.next();
	}

	skip() {
		const n = this.cur;
		if (!n) return;
		this.skipped = [...this.skipped, n].slice(-MAX_SKIPPED);
		this.actions = [...this.actions, { n, kind: 'skipped', delta: 0, rated: false }];
		this.next();
	}

	undo() {
		const a = this.actions.at(-1);
		if (!a) return;
		this.actions = this.actions.slice(0, -1);
		if (a.kind === 'skipped') this.skipped = this.skipped.filter((n) => n !== a.n);
		else this.log = this.log.slice(0, -1);
		this.show(a.n);
		this.save();
	}

	practise(n: number) {
		this.show(n);
		this.save();
	}

	// Single integrals

	toggleSaved(n: number) {
		this.saved = this.savedSet.has(n) ? this.saved.filter((x) => x !== n) : [...this.saved, n];
		this.save();
	}

	/** Marks an integral from its own page, without a time. */
	markOne(n: number, ok: boolean) {
		this.log = [...this.log, { n, ok, at: Date.now() }];
		this.actions = [];
		this.save();
	}

	clearOne(n: number) {
		this.log = this.log.filter((a) => a.n !== n);
		this.actions = [];
		this.save();
	}

	// Mocks

	startMock(name: string, n: number[], minutes: number, paper?: string) {
		const now = Date.now();
		this.mock = {
			name,
			paper,
			n,
			i: 0,
			start: now,
			end: now + minutes * 60000,
			ms: n.map(() => 0),
			marks: n.map(() => null)
		};
		this.save();
	}

	updateMock(change: Partial<Mock>) {
		if (!this.mock) return;
		this.mock = { ...this.mock, ...change };
		this.save();
	}

	finishMock() {
		const m = this.mock;
		if (!m?.stopped) return;
		const at = Date.now();
		const seen = new Set<number>();
		const added: Attempt[] = [];
		m.n.forEach((n, i) => {
			const ok = m.marks[i];
			if (ok === null || seen.has(n)) return;
			seen.add(n);
			added.push({ n, ok, ms: m.ms[i], at });
		});
		this.log = [...this.log, ...added];
		this.mocks = [
			...this.mocks,
			{
				at,
				name: m.name,
				...(m.paper ? { paper: m.paper } : {}),
				items: m.n.map((n, i) => ({ n, ok: m.marks[i] })),
				ms: m.stopped - m.start
			}
		];
		this.mock = null;
		this.actions = [];
		this.save();
	}

	dropMock() {
		this.mock = null;
		this.save();
	}

	// Settings

	setTheme(id: string) {
		this.theme = id;
		applyTheme(id);
		this.save();
	}

	setTimer(on: boolean) {
		this.showTimer = on;
		this.save();
	}

	toggleKeys() {
		this.showKeys = !this.showKeys;
		this.save();
	}

	export() {
		return JSON.stringify(this.snapshot());
	}

	import(x: unknown) {
		this.set(clean(x));
		this.actions = [];
		applyTheme(this.theme);
		this.save();
	}

	reset() {
		this.set(clean({ theme: this.theme, showTimer: this.showTimer, showKeys: this.showKeys }));
		this.actions = [];
		this.save();
	}
}

export const store = new Store();

export type Status = 'solved' | 'failed' | 'new';
export const statusOf = (n: number): Status => {
	const s = store.record.seen.get(n);
	return !s ? 'new' : s.last ? 'solved' : 'failed';
};
