export type Integral = {
	/** permanent id. The number of an integral changes when others are added before it, this does not. */
	i: number;
	q: string;
	a: string;
	/** the answer is text with maths between dollar signs */
	t?: 1;
	/** a condition printed under the integral */
	c?: string;
	/** indexes into labels: sources that are not whole papers */
	s?: number[];
};
export type Paper = {
	id: string;
	bee: string;
	ed: string;
	round: string;
	n: number[];
	of: number;
	url: string;
	/** the competition's own time limit in minutes, where one was found */
	min?: number;
	/** the same limit in words */
	time?: string;
};
export type Label = { name: string; url: string };

export let integrals: Integral[] = [];
export let papers: Paper[] = [];
export let labels: Label[] = [];
export const inPapers = new Map<number, Paper[]>();
const numbers = new Map<number, number>();

export const idOf = (n: number) => integrals[n - 1].i;
/** The number an integral has now, from its id. */
export const numberOf = (id: unknown) => numbers.get(id as number);

/** The page of an integral. It carries the id too, so that the link keeps working when the numbers shift. */
export const link = (n: number) => `/i/${n}-${idOf(n).toString(36)}`;
/** Finds the integral a link points to. A plain number is taken as the number it has now. */
export function fromLink(s: string): number | undefined {
	const m = /^(\d+)(?:-([0-9a-z]+))?$/.exec(s);
	if (!m) return;
	const n = m[2] ? numberOf(parseInt(m[2], 36)) : Number(m[1]);
	return n && n <= integrals.length ? n : undefined;
}

let loading: Promise<void> | undefined;

export function loadData(fetcher: typeof fetch): Promise<void> {
	loading ??= (async () => {
		const [i, p] = await Promise.all(
			['integrals', 'papers'].map(async (f) => {
				const r = await fetcher(`/data/${f}.json`);
				if (!r.ok) throw new Error(`Could not load ${f}.json`);
				return r.json();
			})
		);
		integrals = i;
		integrals.forEach((x, k) => numbers.set(x.i, k + 1));
		papers = p.papers;
		labels = p.labels;
		for (const paper of papers)
			for (const n of new Set(paper.n)) {
				const list = inPapers.get(n);
				if (list) list.push(paper);
				else inPapers.set(n, [paper]);
			}
	})().catch((e) => {
		loading = undefined;
		throw e;
	});
	return loading;
}

export const paperName = (p: Paper) => [p.bee, p.ed, p.round].filter(Boolean).join(', ');
