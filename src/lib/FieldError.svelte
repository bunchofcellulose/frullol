<script lang="ts">
	/** Shows what is wrong with a field, in the site's own style rather than the browser's. Works for every form. */
	let shown = $state<{ text: string; x: number; y: number } | null>(null);

	function say(f: HTMLInputElement): string {
		const { min, max, step, validity: v } = f;
		if (v.valueMissing || v.badInput) return min && max ? `Enter a number from ${min} to ${max}` : 'Enter a number';
		if (v.rangeUnderflow || v.rangeOverflow)
			return min && max ? `Enter a number from ${min} to ${max}` : min ? `Enter ${min} or more` : `Enter ${max} or less`;
		if (v.stepMismatch) return !step || step === '1' ? 'Enter a whole number' : `Enter a multiple of ${step}`;
		return f.validationMessage;
	}
	const hide = () => (shown = null);

	$effect(() => {
		const invalid = (e: Event) => {
			e.preventDefault();
			// Every wrong field reports itself. Only the first is shown.
			if (shown) return;
			const f = e.target as HTMLInputElement;
			f.focus();
			const r = f.getBoundingClientRect();
			shown = { text: say(f), x: r.left + scrollX, y: r.bottom + scrollY };
			f.setAttribute('aria-invalid', 'true');
			const clear = () => {
				f.removeAttribute('aria-invalid');
				hide();
			};
			f.addEventListener('input', clear, { once: true });
			f.addEventListener('blur', clear, { once: true });
		};
		document.addEventListener('invalid', invalid, true);
		return () => document.removeEventListener('invalid', invalid, true);
	});

	/** Kept inside the screen. */
	const fit = (el: HTMLElement) => {
		const over = el.getBoundingClientRect().right - (document.documentElement.clientWidth - 12);
		if (over > 0) el.style.marginLeft = `${-over}px`;
	};
</script>

<svelte:window onresize={hide} onkeydown={(e) => e.key === 'Escape' && hide()} />
<div role="alert">
	{#if shown}
		<p
			class="num absolute z-30 mt-1.5 rounded-lg bg-fg px-3 py-1.5 text-[0.85rem] whitespace-nowrap text-bg"
			style:left="{shown.x}px"
			style:top="{shown.y}px"
			{@attach fit}
		>
			{shown.text}
		</p>
	{/if}
</div>
