<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { link, paperName, papers } from '$lib/data';
	import { centre } from '$lib/centre';
	import Question from '$lib/Question.svelte';
	import Keys from '$lib/Keys.svelte';
	import Select from '$lib/Select.svelte';
	import { clock, ratingOf, TOTAL } from '$lib/rating';
	import Sources from '$lib/Sources.svelte';
	import { store } from '$lib/store.svelte';

	// Setting up
	const bees = [...new Set(papers.map((p) => p.bee))];
	const asked = papers.find((p) => p.id === page.url.searchParams.get('paper'));
	let bee = $state(asked?.bee ?? bees[0]);
	const editions = $derived([...new Set(papers.filter((p) => p.bee === bee).map((p) => p.ed))]);
	let pickedEd = $state(asked?.ed ?? '');
	const ed = $derived(editions.includes(pickedEd) ? pickedEd : editions[0]);
	const edLabel = $derived(ed.length === 1 ? 'Edition' : 'Year');
	const rounds = $derived(papers.filter((p) => p.bee === bee && p.ed === ed));
	let pickedId = $state(asked?.id ?? '');
	const paper = $derived(rounds.find((p) => p.id === pickedId) ?? rounds[0]);
	const paperDefault = $derived(paper.min ?? paper.n.length * 2);
	/** Goes back to the competition's time when another paper is picked. */
	let paperMinutes = $derived<number | null>(paper && paperDefault);

	let count = $state(10);
	let level = $state('mine');
	let lo = $state(1500);
	let hi = $state(2000);
	let minutes = $derived<number | null>((count || 0) * 2);
	let message = $state('');

	function startPaper(e: SubmitEvent) {
		e.preventDefault();
		store.startMock(paperName(paper), paper.n, paperMinutes ?? paperDefault, paper.id);
		scrollTo(0, 0);
	}

	function startLevel(e: SubmitEvent) {
		e.preventDefault();
		const from = level === 'mine' ? store.record.rating - 200 : lo;
		const to = level === 'mine' ? store.record.rating + 100 : hi;
		const all = Array.from({ length: TOTAL }, (_, i) => i + 1);
		let pool = all.filter((n) => ratingOf(n) >= from && ratingOf(n) <= to);
		if (level === 'mine' && pool.length < count)
			// Past either end of the scale, take the nearest integrals.
			pool = all
				.toSorted((a, b) => Math.abs(ratingOf(a) - from) - Math.abs(ratingOf(b) - from))
				.slice(0, Math.max(100, count));
		if (pool.length < count) {
			message = `There are only ${pool.length} integrals rated ${from} to ${to}. Widen the range or ask for fewer.`;
			return;
		}
		message = '';
		// New integrals first, then ones already tried.
		const order = new Map(pool.map((n) => [n, (store.record.seen.has(n) ? 1 : 0) + Math.random()]));
		const n = pool.toSorted((a, b) => order.get(a)! - order.get(b)!).slice(0, count);
		n.sort((a, b) => a - b);
		store.startMock(
			level === 'mine' ? `${count} around my level` : `${count} rated ${from} to ${to}`,
			n,
			minutes ?? count * 2
		);
		scrollTo(0, 0);
	}

	// Running
	const m = $derived(store.mock);
	let now = $state(Date.now());
	let since = Date.now();

	const timed = () => {
		const mock = store.mock!;
		const t = Math.min(Date.now(), mock.end);
		const ms = mock.ms.with(mock.i, mock.ms[mock.i] + Math.max(0, t - Math.max(since, mock.start)));
		since = Date.now();
		return ms;
	};
	const to = (i: number) => store.updateMock({ ms: timed(), i });
	const stop = () => store.updateMock({ ms: timed(), stopped: Math.min(Date.now(), store.mock!.end) });

	onMount(() => {
		const t = setInterval(() => {
			now = Date.now();
			if (store.mock && !store.mock.stopped && now >= store.mock.end) stop();
		}, 250);
		return () => {
			clearInterval(t);
			if (store.mock && !store.mock.stopped) store.updateMock({ ms: timed() });
		};
	});

	// Marking
	const score = $derived(m?.marks.filter((x) => x === true).length ?? 0);
	const mark = (i: number, v: boolean | null) => store.updateMock({ marks: store.mock!.marks.with(i, v) });
	const choices = [
		['Solved', true],
		['Failed', false],
		['Not tried', null]
	] as const;

	const date = (t: number) => new Date(t).toLocaleDateString(undefined, { dateStyle: 'medium' });

	function key(e: KeyboardEvent) {
		if (!m || m.stopped || e.metaKey || e.ctrlKey || e.altKey) return;
		if (e.key === 'ArrowRight' && m.i < m.n.length - 1) to(m.i + 1);
		else if (e.key === 'ArrowLeft' && m.i > 0) to(m.i - 1);
	}
</script>

<svelte:window onkeydown={key} />
<svelte:head><title>Mock | Frullol</title></svelte:head>

{#if !m}
	<h1>Mock</h1>
	<p class="mt-2 max-w-[36rem]">
		Work on paper against the clock. When you finish, or time runs out, you see the answers and mark
		yourself.
	</p>

	<section class="part">
	<h2>Past paper</h2>
	<div>
	<form class="flex flex-wrap items-end gap-x-3 gap-y-2" onsubmit={startPaper}>
		<Select class="w-full sm:w-64" label="Bee" bind:value={bee} options={bees.map((b) => ({ value: b, label: b }))} />
		{#if editions.length > 1 || ed}
			<Select
				class={editions.some((x) => x.length > 4) ? 'w-44' : 'w-28'}
				label={edLabel}
				value={ed}
				onchange={(v) => (pickedEd = v)}
				options={editions.map((x) => ({ value: x, label: x || 'Undated' }))}
			/>
		{/if}
		<Select
			class="w-52"
			label="Round"
			value={paper.id}
			onchange={(v) => (pickedId = v)}
			options={rounds.map((p) => ({ value: p.id, label: p.round }))}
		/>
		<label class="grid gap-1">
			<span class="text-muted">Minutes</span>
			<input class="field w-24" type="number" min="1" max="600" placeholder={String(paperDefault)} bind:value={paperMinutes} />
		</label>
		<button class="btn btn-main">Start</button>
	</form>
	<p class="num mt-2 text-muted">
		{paper.n.length} integral{paper.n.length === 1 ? '' : 's'}{paper.n.length < paper.of
			? `. The original has ${paper.of}; the rest are not in the workbook`
			: ''}.
		{#if paper.url}<a class="link" href={paper.url} target="_blank" rel="noreferrer">Source</a>{/if}
	</p>
	<p class="num text-muted">
		{#if paper.time}Time in the competition: {paper.time}.{:else}No time limit was found for this one, so it is set to two minutes per integral.{/if}
	</p>
	</div>
	</section>

	<section class="part">
	<h2>By difficulty</h2>
	<div>
	<form class="flex flex-wrap items-end gap-x-3 gap-y-2" onsubmit={startLevel}>
		<label class="grid gap-1">
			<span class="text-muted">Integrals</span>
			<input class="field w-24" type="number" min="1" max="100" required bind:value={count} />
		</label>
		<Select
			class="w-48"
			label="Difficulty"
			bind:value={level}
			options={[
				{ value: 'mine', label: 'Around my level' },
				{ value: 'range', label: 'Choose ratings' }
			]}
		/>
		{#if level === 'range'}
			<label class="grid gap-1">
				<span class="text-muted">From</span>
				<input class="field w-24" type="number" min="0" max={ratingOf(TOTAL)} required bind:value={lo} />
			</label>
			<label class="grid gap-1">
				<span class="text-muted">To</span>
				<input class="field w-24" type="number" min="0" required bind:value={hi} />
			</label>
		{/if}
		<label class="grid gap-1">
			<span class="text-muted">Minutes</span>
			<input class="field w-24" type="number" min="1" max="600" placeholder={String((count || 0) * 2)} bind:value={minutes} />
		</label>
		<button class="btn btn-main">Start</button>
	</form>
	<p class="mt-2 text-bad" role="status">{message}</p>
	</div>
	</section>

	{#if store.mocks.length}
		<section class="part">
		<h2>Past mocks</h2>
		<div class="overflow-x-auto">
			<table class="num w-full">
				<thead><tr><th>Date</th><th>Mock</th><th>Score</th><th>Time</th></tr></thead>
				<tbody>
					{#each store.mocks.toReversed() as r (r.at)}
						<tr>
							<td class="whitespace-nowrap">{date(r.at)}</td>
							<td>{r.name}</td>
							<td class="whitespace-nowrap">{r.items.filter((x) => x.ok).length} of {r.items.length}</td>
							<td>{clock(r.ms)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		</section>
	{/if}
{:else if !m.stopped}
	<div class="stage min-h-[40dvh] text-[1.55rem] sm:text-[2.3rem]" {@attach centre}>
		<div class="stage-side"></div>
		<div class="stage-mid py-2">{#key m.i}<Question n={m.n[m.i]} center min={0.45} />{/key}</div>
		<div class="stage-side"></div>
	</div>
	<div class="num mx-auto mb-2 flex w-full max-w-lg items-end justify-between gap-6">
		<div class="min-w-0">
			<h1 class="text-[0.85rem] leading-normal tracking-normal text-muted">{m.name}</h1>
			<p>{m.i + 1} of {m.n.length}</p>
		</div>
		<p class={['shrink-0', m.end - now < 60000 ? 'text-bad' : 'text-muted']}>{clock(m.end - now + 999)} left</p>
	</div>
	<div class="mx-auto grid w-full max-w-lg grid-cols-3 gap-2">
		<button class="btn" disabled={m.i === 0} onclick={() => to(m.i - 1)}>Previous</button>
		<button class="btn" onclick={() => confirm('Stop the clock and see the answers?') && stop()}>Finish</button>
		<button class="btn" disabled={m.i === m.n.length - 1} onclick={() => to(m.i + 1)}>Next</button>
	</div>
	<div class="num mx-auto mt-4 flex max-w-2xl flex-wrap justify-center gap-1">
		{#each m.n as _, i (i)}
			<button
				class="min-h-10 min-w-10 rounded-lg {i === m.i ? 'bg-tint' : 'text-muted hover:text-fg'}"
				aria-label="Integral {i + 1}"
				aria-current={i === m.i ? 'step' : undefined}
				onclick={() => to(i)}>{i + 1}</button
			>
		{/each}
	</div>
	{#if store.showKeys}
		<div class="mx-auto mt-4 hidden can-hover:block">
			<Keys keys={[[['←'], 'previous'], [['→'], 'next']]} />
		</div>
	{/if}
{:else}
	<h1>{m.name}</h1>
	<p class="num mt-2">
		{score} of {m.n.length} in {clock(m.stopped - m.start)}.
		<span class="text-muted">Mark your work, then save the score.</span>
	</p>
	<ol class="mt-6">
		{#each m.n as n, i (i)}
			<li class="border-t py-5">
				<div class="num flex justify-between text-muted">
					<span>{i + 1}. <a class="link" href={link(n)} target="_blank">No. {n}</a></span>
					<span>{clock(m.ms[i])}</span>
				</div>
				<div class="mt-2 grid items-center gap-x-10 gap-y-2 text-[1.2rem] md:grid-cols-2">
					<Question {n} />
					<Question {n} answer />
				</div>
				<fieldset class="mt-2 flex flex-wrap gap-x-5">
					<legend class="sr-only">Result for {i + 1}</legend>
					{#each choices as [name, v] (name)}
						<label class="flex min-h-10 cursor-pointer items-center gap-2">
							<input type="radio" class="accent-fg" name="mark-{i}" checked={m.marks[i] === v} onchange={() => mark(i, v)} />
							{name}
						</label>
					{/each}
				</fieldset>
				{#if !m.paper}<p class="text-[0.85rem] text-muted">Source: <Sources {n} max={3} /></p>{/if}
			</li>
		{/each}
	</ol>
	<div class="mt-4 flex flex-wrap items-center gap-2">
		<button class="btn btn-main" onclick={() => { store.finishMock(); scrollTo(0, 0); }}>Save score, {score} of {m.n.length}</button>
		<button class="btn" onclick={() => confirm('Discard this mock? The marks will not be kept.') && store.dropMock()}>Discard</button>
	</div>
	<p class="mt-2 text-muted">First attempts change your rating. Integrals left as not tried do not count.</p>
{/if}
