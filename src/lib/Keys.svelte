<script lang="ts">
	/** A strip listing keyboard shortcuts: the keys, then what they do. */
	let { keys }: { keys: [string[], string][] } = $props();
	const names: Record<string, string> = { '←': 'Left arrow', '→': 'Right arrow', '↑': 'Up arrow', '↓': 'Down arrow' };
</script>

<ul class="flex flex-wrap justify-between gap-x-4 gap-y-2 border-y py-2.5 text-[0.85rem] text-muted" aria-label="Keyboard shortcuts">
	{#each keys as [caps, what] (what)}
		<li class="flex items-center gap-1.5">
			{#each caps as c (c)}
				<kbd class="inline-flex h-6 min-w-6 items-center justify-center rounded-[0.3rem] border px-1.5 font-serif text-[0.78rem] text-fg">
					{#if names[c]}<span class="sr-only">{names[c]}</span><span aria-hidden="true">{c}</span>{:else}{c}{/if}
				</kbd>
			{/each}
			{what}
		</li>
	{/each}
</ul>
