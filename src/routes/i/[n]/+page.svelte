<script lang="ts">
	import { goto } from '$app/navigation';
	import { inPapers, link, paperName } from '$lib/data';
	import Question from '$lib/Question.svelte';
	import { clock, ratingOf, TOTAL } from '$lib/rating';
	import SaveButton from '$lib/SaveButton.svelte';
	import Sources from '$lib/Sources.svelte';
	import Tools from '$lib/Tools.svelte';
	import { store } from '$lib/store.svelte';

	let { data } = $props();
	const n = $derived(data.n);
	let shownFor = $state(0);
	const shown = $derived(shownFor === n);
	const past = $derived(
		store.log.map((a, i) => ({ ...a, delta: store.record.deltas[i] })).filter((a) => a.n === n)
	);
	const date = (t: number) => new Date(t).toLocaleDateString(undefined, { dateStyle: 'medium' });
</script>

<svelte:head><title>No. {n} | Frullol</title></svelte:head>

<div class="flex flex-wrap items-center justify-between gap-x-6">
	<div class="num flex items-baseline gap-4">
		<h1>No. {n}</h1>
		<p class="text-muted">Rated {ratingOf(n)}</p>
	</div>
	<div class="-mx-2 flex items-center gap-2 text-muted sm:gap-3"><Tools {n} /><SaveButton {n} /></div>
</div>

<div class="flex min-h-[38dvh] flex-col justify-center py-8 text-[1.55rem] sm:text-[2.1rem] short:py-4">
	<Question {n} center min={0.45} />
	<div class="mt-6 flex min-h-[2.6em] flex-col justify-center text-center text-[0.85em]">
		{#if shown}
			<div class="answer"><Question {n} answer center min={0.45} /></div>
		{:else}
			<button class="mx-auto min-h-11 px-4 text-[1rem] text-muted hover:text-fg" onclick={() => (shownFor = n)}>Show the answer</button>
		{/if}
	</div>
</div>

<div class="flex flex-wrap items-center justify-center gap-2">
	<button class="btn btn-bad" onclick={() => store.markOne(n, false)}>Failed</button>
	<button class="btn btn-ok" onclick={() => store.markOne(n, true)}>Solved</button>
	<button
		class="btn"
		onclick={() => {
			store.practise(n);
			goto('/');
		}}>Practise with the timer</button
	>
</div>

<section class="part">
	<h2>Source</h2>
	<div>
		<p><Sources {n} /></p>
		{#each inPapers.get(n) ?? [] as p (p.id)}
			<p class="mt-1"><a class="link" href="/mock?paper={p.id}">Sit {paperName(p)} as a mock</a></p>
		{/each}
	</div>
</section>

{#if past.length}
	<section class="part">
		<h2>Your attempts</h2>
		<div>
			<table class="num -mt-1.5">
				<tbody class="[&>tr:first-child>td]:border-t-0">
					{#each past as a, i (i)}
						<tr>
							<td>{date(a.at)}</td>
							<td class={a.ok ? 'text-ok' : 'text-bad'}>{a.ok ? 'Solved' : 'Failed'}</td>
							<td>{a.ms === undefined ? 'Not timed' : clock(a.ms)}</td>
							<td class="text-muted">{i ? 'Not rated' : `${a.delta < 0 ? '−' : '+'}${Math.abs(a.delta)}`}</td>
						</tr>
					{/each}
				</tbody>
			</table>
			<button
				class="link mt-1 py-2 text-muted"
				onclick={() => confirm(`Delete your attempts at No. ${n}? Your rating will be worked out again without them.`) && store.clearOne(n)}
				>Delete these attempts</button
			>
		</div>
	</section>
{/if}

<nav class="num mt-12 flex justify-between text-muted" aria-label="Neighbouring integrals">
	{#if n > 1}<a class="py-2 hover:text-fg" href={link(n - 1)}>No. {n - 1}</a>{:else}<span></span>{/if}
	{#if n < TOTAL}<a class="py-2 hover:text-fg" href={link(n + 1)}>No. {n + 1}</a>{/if}
</nav>
