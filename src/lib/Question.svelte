<script lang="ts">
	import { integrals } from './data';
	import Fit from './Fit.svelte';
	import { mixed } from './tex';

	let {
		n,
		answer = false,
		center = false,
		min = 0.6
	}: { n: number; answer?: boolean; center?: boolean; min?: number } = $props();
	const x = $derived(integrals[n - 1]);
</script>

{#if answer}
	<div class="soln">
		{#if x.t}
			<p class={['overflow-x-auto overflow-y-hidden', center && 'text-center']}>{@html mixed(x.a)}</p>
		{:else}
			<Fit s={x.a} {center} {min} />
		{/if}
	</div>
{:else}
	<Fit s={x.q} {center} {min} />
	{#if x.c}
		<p class={['mt-1 overflow-x-auto overflow-y-hidden text-[0.85em]', center && 'text-center']}>{@html mixed(x.c)}</p>
	{/if}
{/if}
