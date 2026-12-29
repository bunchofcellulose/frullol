<script lang="ts">
	import { inPapers, integrals, labels, paperName } from './data';

	/** The papers and other places an integral came from. */
	let { n, max = Infinity }: { n: number; max?: number } = $props();

	const all = $derived([
		...(inPapers.get(n) ?? []).map((p) => ({ name: paperName(p), url: p.url, paper: p.id })),
		...[...new Map((integrals[n - 1].s ?? []).map((i) => [labels[i].name, labels[i]])).values()].map(
			(l) => ({ name: l.name, url: l.url, paper: '' })
		)
	]);
</script>

{#if !all.length}
	No source known
{:else}
	{#each all.slice(0, max) as s, i (i)}{i ? '; ' : ''}{#if s.url}<a
				class="link"
				href={s.url}
				target="_blank"
				rel="noreferrer">{s.name}</a
			>{:else}{s.name}{/if}{/each}{#if all.length > max}{`; ${all.length - max} more`}{/if}
{/if}
