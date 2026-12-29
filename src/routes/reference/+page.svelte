<script lang="ts">
	import Fit from '$lib/Fit.svelte';
	import { mixed } from '$lib/tex';

	type Section = { title: string; groups: { title: string; f: string[]; p?: string[] }[] };
	let { data } = $props();
	const sections = $derived(data.sections as Section[]);
</script>

<svelte:head><title>Reference | Frullol</title></svelte:head>
<h1>Reference</h1>
<nav class="mt-2 flex flex-wrap gap-x-5 text-muted" aria-label="Sections">
	{#each sections as s, i (i)}<a class="py-1.5 hover:text-fg" href="#s{i}">{s.title}</a>{/each}
</nav>

{#each sections as s, i (i)}
	<section id="s{i}" class="part scroll-mt-6">
		<h2>{s.title}</h2>
		<div class="grid gap-8">
			{#each s.groups as g (g.title)}
				<div class="min-w-0">
					<h3 class="text-muted">{@html mixed(g.title)}</h3>
					{#if g.p}
						<ul class="mt-2 grid max-w-[68ch] list-disc gap-1.5 pl-5 marker:text-muted">
							{#each g.p as p, j (j)}<li>{@html mixed(p)}</li>{/each}
						</ul>
					{/if}
					<ul class="mt-2 grid gap-x-10 gap-y-1.5 md:grid-cols-2">
						{#each g.f as f, j (j)}<li class="min-w-0"><Fit s={f} min={0.7} /></li>{/each}
					</ul>
				</div>
			{/each}
		</div>
	</section>
{/each}
