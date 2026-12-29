<script lang="ts">
	import { tex } from './tex';

	/** A formula shrunk to the width available. Below the smallest size it scrolls sideways. */
	let {
		s,
		min = 0.6,
		center = false
	}: { s: string; min?: number; center?: boolean } = $props();

	let box: HTMLElement;
	let inner: HTMLElement;
	/** Still too wide at the smallest size, so a finger scrolls it instead of swiping the card. */
	let wide = $state(false);

	function fit() {
		inner.style.fontSize = '1em';
		const room = box.clientWidth;
		const need = inner.offsetWidth;
		if (room && need > room) inner.style.fontSize = `${Math.max(min, (room / need) * 0.995)}em`;
		wide = room > 0 && inner.offsetWidth > room + 1;
	}

	$effect(() => {
		void s;
		fit();
		const watch = new ResizeObserver(fit);
		watch.observe(box);
		document.fonts?.ready.then(() => box && fit());
		return () => watch.disconnect();
	});
</script>

<div bind:this={box} class={['overflow-x-auto overflow-y-hidden py-1', center && 'text-center', wide && 'touch-pan-x touch-pan-y']}>
	<span bind:this={inner} class="inline-block whitespace-nowrap">{@html tex(s)}</span>
</div>
