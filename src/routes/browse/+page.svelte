<script lang="ts">
	import { goto, replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { link, papers } from '$lib/data';
	import Question from '$lib/Question.svelte';
	import { ratingOf, TOTAL } from '$lib/rating';
	import SaveButton from '$lib/SaveButton.svelte';
	import Select from '$lib/Select.svelte';
	import { statusOf, store } from '$lib/store.svelte';

	/** Listed at first, and added each time the end of the list comes near. */
	const PER = 60;
	const bees = [...new Set(papers.map((p) => p.bee))].sort((a, b) => a.localeCompare(b));

	const q = $derived(page.url.searchParams);
	const show = $derived(q.get('show') ?? 'all');
	const bee = $derived(q.get('bee') ?? '');
	const ofBee = $derived(bee ? papers.filter((p) => p.bee === bee) : []);
	const editions = $derived([...new Set(ofBee.map((p) => p.ed))]);
	const ed = $derived(q.get('ed'));
	const rounds = $derived([...new Set(ofBee.filter((p) => ed === null || p.ed === ed).map((p) => p.round))]);
	const round = $derived(q.get('round'));
	const from = $derived(q.get('from') ?? '');
	const to = $derived(q.get('to') ?? '');
	const hardFirst = $derived(q.get('sort') === 'hard');

	const found = $derived.by(() => {
		const lo = from === '' ? -Infinity : Number(from);
		const hi = to === '' ? Infinity : Number(to);
		const out: number[] = [];
		const wanted = new Set(
			ofBee.filter((p) => (ed === null || p.ed === ed) && (round === null || p.round === round)).flatMap((p) => p.n)
		);
		for (let n = 1; n <= TOTAL; n++) {
			const r = ratingOf(n);
			if (r < lo || r > hi) continue;
			if (show === 'saved' ? !store.savedSet.has(n) : show !== 'all' && statusOf(n) !== show) continue;
			if (bee && !wanted.has(n)) continue;
			out.push(n);
		}
		return hardFirst ? out.reverse() : out;
	});
	const listed = $derived(page.state.rows ?? PER);
	const rows = $derived(found.slice(0, listed).map((n) => ({ n, s: statusOf(n) })));

	/** Lists more when the end of the list is within a screen or so. Runs again after each addition. */
	const more = (el: HTMLElement) => {
		const rows = listed + PER;
		const watch = new IntersectionObserver(
			([e]) => e.isIntersecting && replaceState('', { rows }),
			{ rootMargin: '1200px' }
		);
		watch.observe(el);
		return () => watch.disconnect();
	};

	/** Changes filters. Null takes one off. */
	function set(changes: Record<string, string | null>) {
		const u = new URL(page.url);
		for (const [name, value] of Object.entries(changes))
			if (value === null) u.searchParams.delete(name);
			else u.searchParams.set(name, value);
		goto(u, { replaceState: true, keepFocus: true, noScroll: true });
	}
	/** A round that the new year did not have is taken off. */
	const setEd = (v: string | null) =>
		set({
			ed: v,
			...(round !== null && !ofBee.some((p) => p.round === round && (v === null || p.ed === v)) && { round: null })
		});
	// A paper can have no year, so "any" needs a value of its own.
	const ANY = '*';
	const any = (v: string) => (v === ANY ? null : v);

	const shows = [
		['', 'All'],
		['new', 'New'],
		['solved', 'Solved'],
		['failed', 'Failed'],
		['saved', 'Saved']
	];

	let number = $state('');
	const open = (e: SubmitEvent) => {
		e.preventDefault();
		const n = Number(number);
		if (Number.isInteger(n) && n >= 1 && n <= TOTAL) goto(link(n));
	};
</script>

<svelte:head><title>Browse | Frullol</title></svelte:head>
<div class="num flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
	<div class="flex items-baseline gap-4">
		<h1>Browse</h1>
		<p class="text-muted" role="status">
			{found.length.toLocaleString('en')} integral{found.length === 1 ? '' : 's'}
		</p>
	</div>
	<form class="flex items-center gap-2" onsubmit={open}>
		<label class="flex items-center gap-2">
			<span class="text-muted">No.</span>
			<input class="field w-20" type="number" min="1" max={TOTAL} required bind:value={number} />
		</label>
		<button class="btn">Open</button>
	</form>
</div>

<div class="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
	<div class="-mx-2 flex flex-wrap" role="group" aria-label="Show">
		{#each shows as [id, name] (id)}
			<button class="min-h-10 px-2 text-muted hover:text-fg aria-pressed:text-fg aria-pressed:underline aria-pressed:decoration-1 aria-pressed:underline-offset-[0.35em]" aria-pressed={show === (id || 'all')} onclick={() => set({ show: id || null })}>{name}</button>
		{/each}
	</div>
	<div class="num flex items-center gap-2">
		<span class="text-muted">Rated</span>
		<input class="field w-18" type="number" min="0" step="50" placeholder={String(ratingOf(1))} aria-label="Lowest rating" value={from} onchange={(e) => set({ from: e.currentTarget.value || null })} />
		<span class="text-muted">to</span>
		<input class="field w-18" type="number" min="0" step="50" placeholder={String(ratingOf(TOTAL))} aria-label="Highest rating" value={to} onchange={(e) => set({ to: e.currentTarget.value || null })} />
	</div>
</div>

<div class="mt-2 flex flex-wrap gap-2">
	<Select
		class="w-full sm:w-72"
		label="Source"
		showLabel={false}
		value={bee || ANY}
		onchange={(v) => set({ bee: any(v), ed: null, round: null })}
		options={[{ value: ANY, label: 'Any source' }, ...bees.map((b) => ({ value: b, label: b }))]}
	/>
	{#if editions.length > 1}
		<Select
			class="w-[calc(50%-0.25rem)] sm:w-44"
			label="Year"
			showLabel={false}
			value={ed ?? ANY}
			onchange={(v) => setEd(any(v))}
			options={[{ value: ANY, label: 'Any year' }, ...editions.map((x) => ({ value: x, label: x || 'Undated' }))]}
		/>
	{/if}
	{#if rounds.length > 1 || round !== null}
		<Select
			class="w-[calc(50%-0.25rem)] sm:w-60"
			label="Round"
			showLabel={false}
			value={round ?? ANY}
			onchange={(v) => set({ round: any(v) })}
			options={[{ value: ANY, label: 'Any round' }, ...rounds.map((x) => ({ value: x, label: x || 'Unnamed' }))]}
		/>
	{/if}
	<Select
		class="w-full sm:ml-auto sm:w-44"
		label="Order"
		showLabel={false}
		value={hardFirst ? 'hard' : ''}
		onchange={(v) => set({ sort: v || null })}
		options={[{ value: '', label: 'Easiest first' }, { value: 'hard', label: 'Hardest first' }]}
	/>
</div>

<ul class="mt-5 grid grid-cols-1 gap-x-2 sm:-mx-3 sm:grid-cols-2 min-[60rem]:grid-cols-3">
	{#each rows as { n, s } (n)}
		<li class="relative flex min-h-16 items-center gap-3 rounded-lg py-1 can-hover:hover:bg-tint sm:px-3">
			<div class="num w-12 shrink-0 leading-tight">
				<a class="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2" href={link(n)}><span class="sr-only">No. </span>{n}</a>
				<div class="text-[0.8rem] text-muted"><span class="sr-only">Rating </span>{ratingOf(n)}</div>
				{#if s !== 'new'}
					<div class="text-[0.8rem] {s === 'solved' ? 'text-ok' : 'text-bad'}">{s === 'solved' ? 'Solved' : 'Failed'}</div>
				{/if}
			</div>
			<!-- A link of its own, as formulas lie above the one that covers the row. -->
			<a class="min-w-0 flex-1" href={link(n)} tabindex="-1" aria-hidden="true"><Question {n} /></a>
			<div class="relative z-10 -mr-2"><SaveButton {n} /></div>
		</li>
	{:else}
		<li class="col-span-full py-10 text-muted">Nothing matches these filters.</li>
	{/each}
</ul>

{#if listed < found.length}<div {@attach more}></div>{/if}
