<script lang="ts">
	import { store } from './store.svelte';
	let { n, label = false }: { n: number; label?: boolean } = $props();
	const on = $derived(store.savedSet.has(n));
</script>

<button
	class={['inline-flex shrink-0 min-h-10 min-w-8 items-center justify-center gap-2 hover:text-fg', !on && 'text-muted']}
	aria-pressed={on}
	aria-label={label ? undefined : `Save No. ${n}`}
	onclick={(e) => {
		store.toggleSaved(n);
		if (e.detail) e.currentTarget.blur();
	}}
>
	<svg width="14" height="18" viewBox="0 0 14 18" stroke="currentColor" stroke-width="1.3" aria-hidden="true">
		<path d="M1.5 1.5H12.5V16L7 11.5L1.5 16Z" fill={on ? 'currentColor' : 'none'} />
	</svg>
	{#if label}{on ? 'Saved' : 'Save'}{/if}
</button>
