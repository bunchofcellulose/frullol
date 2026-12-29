<script lang="ts">
	import RatingChart from '$lib/RatingChart.svelte';
	import { clock, SETTLING, ratingOf, TOTAL } from '$lib/rating';
	import { link } from '$lib/data';
	import { store } from '$lib/store.svelte';

	const r = $derived(store.record);
	const solved = $derived([...r.seen.values()].filter((s) => s.last).length);
	const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
	const times = $derived(store.log.flatMap((a) => (a.ms === undefined ? [] : [a.ms])));
	const best = $derived(r.history.length ? Math.max(...r.history.map((p) => p.rating)) : null);

	const BANDS = [0, 1000, 1250, 1500, 1750, 2000, 2250, 2500, 2750, 3000, Infinity];
	const bands = $derived(
		BANDS.slice(0, -1)
			.map((lo, i) => {
				const hi = BANDS[i + 1];
				const inside = (n: number) => ratingOf(n) >= lo && ratingOf(n) < hi;
				const first = r.history.filter((p) => inside(p.n));
				return {
					name: hi === Infinity ? `${lo} and up` : `${lo} to ${hi - 1}`,
					tried: first.length,
					ok: first.filter((p) => p.ok).length,
					ms: mean(store.log.flatMap((a) => (a.ms !== undefined && inside(a.n) ? [a.ms] : [])))
				};
			})
			.filter((b) => b.tried)
	);
	const recent = $derived(
		store.log
			.map((a, i) => ({ ...a, delta: r.deltas[i], i }))
			.slice(-20)
			.reverse()
	);
	const signed = (d: number) => (d < 0 ? `−${-d}` : `+${d}`);
	const date = (t: number) =>
		new Date(t).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
	const figures = $derived([
		['Rating', r.rating],
		['Best rating', best ?? 'None yet'],
		['Solved', solved],
		['Failed', r.seen.size - solved],
		['Saved', store.saved.length],
		['Average time', times.length ? clock(mean(times)!) : 'None yet']
	]);
</script>

<svelte:head><title>Stats | Frullol</title></svelte:head>
<h1>Stats</h1>

<dl class="num mt-6 grid grid-cols-2 gap-x-6 gap-y-5 min-[24rem]:grid-cols-3 md:grid-cols-6">
	{#each figures as [name, value] (name)}
		<div>
			<dt class="text-muted">{name}</dt>
			<dd class="text-[1.6rem] leading-tight">{value}</dd>
		</div>
	{/each}
</dl>
<p class="num mt-3 text-muted">
	{r.seen.size.toLocaleString('en')} of {TOTAL.toLocaleString('en')} integrals tried.
	{#if r.rated < SETTLING}
		Your rating moves a lot during the first {SETTLING} integrals, then settles.
	{/if}
</p>

{#if !store.log.length}
	<p class="mt-8">Nothing to show yet. <a class="link" href="/">Start practising</a></p>
{:else}
	<section class="part">
	<h2>Rating</h2>
	<div><RatingChart history={r.history} /></div>
	</section>

	<section class="part">
	<h2>By difficulty</h2>
	<div class="overflow-x-auto">
		<table class="num w-full">
			<thead><tr><th>Integral rating</th><th>Tried</th><th>Solved first time</th><th>Average time</th></tr></thead>
			<tbody>
				{#each bands as b (b.name)}
					<tr>
						<td>{b.name}</td>
						<td>{b.tried}</td>
						<td>{b.ok} ({Math.round((100 * b.ok) / b.tried)}%)</td>
						<td>{b.ms === null ? 'Not timed' : clock(b.ms)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	</section>

	<section class="part">
	<h2>Last {recent.length === 1 ? 'attempt' : `${recent.length} attempts`}</h2>
	<div class="overflow-x-auto">
		<table class="num w-full">
			<thead><tr><th>Integral</th><th>Result</th><th>Rating</th><th>Time</th><th>Date</th></tr></thead>
			<tbody>
				{#each recent as a (a.i)}
					<tr>
						<td><a class="link" href={link(a.n)}>No. {a.n}</a></td>
						<td class={a.ok ? 'text-ok' : 'text-bad'}>{a.ok ? 'Solved' : 'Failed'}</td>
						<td>{signed(a.delta)}</td>
						<td>{a.ms === undefined ? 'Not timed' : clock(a.ms)}</td>
						<td class="whitespace-nowrap">{date(a.at)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	</section>
	<p class="mt-8"><a class="link" href="/mock">Past mocks are on the mock page</a></p>
{/if}
