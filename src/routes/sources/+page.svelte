<script lang="ts">
	import { papers } from '$lib/data';

	type Part = string | [string, string];
	let { data } = $props();
	const sections = $derived(data.sections as { title: string; items: Part[][] }[]);
</script>

<svelte:head><title>Sources | Frullol</title></svelte:head>
<h1>Sources</h1>
<p class="mt-2 max-w-[36rem]">
	The integrals come from the
	<a class="link" href="/integration-workbook.pdf" target="_blank">integration workbook</a> (PDF, 371 pages),
	which was put together from the places below. {papers.length} past papers can be sat as
	<a class="link" href="/mock">mocks</a>.
</p>

{#each sections as s (s.title)}
	<section class="part">
	<h2>{s.title}</h2>
	<ul class="grid gap-2.5">
		{#each s.items as item, i (i)}
			<li>
				{#each item as part, j (j)}{#if typeof part === 'string'}{part}{:else}<a
							class="link"
							href={part[1]}
							target="_blank"
							rel="noreferrer">{part[0]}</a
						>{/if}{/each}
			</li>
		{/each}
	</ul>
	</section>
{/each}
