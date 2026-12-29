<script lang="ts">
	/** A dropdown in the theme's colours, since the browser's own list cannot be styled. Long lists get a search box. */
	type Option = { value: string; label: string };
	let {
		options,
		value = $bindable(),
		label,
		showLabel = true,
		onchange,
		class: width = ''
	}: {
		options: Option[];
		value: string;
		label: string;
		showLabel?: boolean;
		onchange?: (value: string) => void;
		class?: string;
	} = $props();

	const id = $props.id();
	let open = $state(false);
	let active = $state(0);
	let root: HTMLElement;
	let button: HTMLButtonElement;
	let popup = $state<HTMLElement>();
	let list = $state<HTMLElement>();
	let query = $state('');
	const search = $derived(options.length > 12);
	const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
	/** Options holding every word typed, in any order. */
	const shown = $derived.by(() => {
		const words = plain(query).split(/\s+/).filter(Boolean);
		return words.length ? options.filter((o) => words.every((w) => plain(o.label).includes(w))) : options;
	});
	let box = $state({ left: 0, top: 0, width: 0, height: 0, up: false });
	const chosen = $derived(options.find((o) => o.value === value));

	/** Under the button, or above it when there is more room there. */
	function place() {
		const r = button.getBoundingClientRect();
		const below = innerHeight - r.bottom - 12;
		const above = r.top - 12;
		const up = below < 220 && above > below;
		// A list wider than its button must not run off the screen.
		const left = popup ? Math.max(8, Math.min(r.left, document.documentElement.clientWidth - 8 - popup.offsetWidth)) : r.left;
		box = { left, top: up ? r.top - 4 : r.bottom + 4, width: Math.max(r.width, popup?.offsetWidth ?? 0), height: Math.min(340, up ? above : below), up };
	}
	function show(typed = '') {
		query = typed;
		active = typed ? 0 : Math.max(0, options.findIndex((o) => o.value === value));
		popup = undefined;
		place();
		open = true;
		// Safari does not focus a button when it is clicked.
		button.focus();
	}
	function choose(i: number) {
		const next = shown[i]?.value;
		open = false;
		button.focus();
		if (next === undefined || next === value) return;
		value = next;
		onchange?.(next);
	}

	$effect(() => {
		if (open) list?.children[active]?.scrollIntoView({ block: 'nearest' });
	});
	/** Goes straight to the search box, except on a phone, where the keyboard would cover the list. */
	const focusSearch = (el: HTMLElement) => {
		if (matchMedia('(hover: hover)').matches) el.focus({ preventScroll: true });
	};

	let typed = '';
	let typedAt = 0;
	function find(c: string) {
		typed = Date.now() - typedAt < 700 ? typed + c : c;
		typedAt = Date.now();
		// The same letter again moves on to the next match.
		const same = [...typed].every((x) => x === typed[0]);
		const want = (same ? typed[0] : typed).toLowerCase();
		const from = same ? active + 1 : 0;
		for (let k = 0; k < options.length; k++) {
			const i = (from + k) % options.length;
			if (options[i].label.toLowerCase().startsWith(want)) return void (active = i);
		}
	}

	function key(e: KeyboardEvent) {
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		const letter = e.key.length === 1 && e.key !== ' ';
		const last = shown.length - 1;
		const typing = e.target !== button;
		if (!open) {
			if (!letter && !['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) return;
			show(letter && search ? e.key : '');
			if (letter && !search) find(e.key);
		} else if (typing && (letter || e.key === ' ' || e.key === 'Home' || e.key === 'End')) return e.stopPropagation();
		else if (e.key === 'Tab') return choose(active);
		else if (e.key === 'ArrowDown') active = Math.min(last, active + 1);
		else if (e.key === 'ArrowUp') active = Math.max(0, active - 1);
		else if (e.key === 'PageDown') active = Math.min(last, active + 7);
		else if (e.key === 'PageUp') active = Math.max(0, active - 7);
		else if (e.key === 'Home') active = 0;
		else if (e.key === 'End') active = last;
		else if (e.key === 'Enter' || (e.key === ' ' && Date.now() - typedAt > 700)) choose(active);
		else if (e.key === 'Escape') {
			open = false;
			button.focus();
		}
		else if (letter && search) {
			query = e.key;
			active = 0;
			popup?.querySelector('input')?.focus();
		} else if (letter) find(e.key);
		else return;
		e.preventDefault();
		e.stopPropagation();
	}
</script>

<svelte:window
	onresize={() => open && place()}
	onscrollcapture={(e) => open && !popup?.contains(e.target as Node) && place()}
	onpointerdown={(e) => {
		const t = e.target as Node;
		if (open && !root.contains(t)) open = false;
	}}
/>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	bind:this={root}
	onfocusout={(e) => !root.contains(e.relatedTarget as Node | null) && document.hasFocus() && (open = false)}
	class={['grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1', width]}
>
	{#if showLabel}
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<span id="{id}-label" class="text-muted" onclick={() => button.focus()}>{label}</span>
	{/if}
	<button
		bind:this={button}
		type="button"
		role="combobox"
		class="field flex w-full items-center justify-between gap-3 text-left"
		aria-label={showLabel ? undefined : label}
		aria-labelledby={showLabel ? `${id}-label` : undefined}
		aria-haspopup="listbox"
		aria-expanded={open}
		aria-controls="{id}-list"
		aria-activedescendant={open ? `${id}-${active}` : undefined}
		onclick={() => (open ? (open = false) : show())}
		onkeydown={key}
	>
		<span class="truncate">{chosen?.label ?? ''}</span>
		<svg class="shrink-0 text-muted" width="10" height="6" viewBox="0 0 10 6" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true">
			<path d="M1 1L5 5L9 1" />
		</svg>
	</button>
	{#if open}
		<!-- Holding the mouse down on the list would take the focus off the button or the search box. -->
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			bind:this={popup}
			class="fixed z-30 flex max-w-[calc(100vw-1rem)] flex-col overflow-hidden rounded-lg border bg-bg shadow-[0_6px_24px_rgb(0_0_0/0.14)]"
			style:left="{box.left}px"
			style:top="{box.top}px"
			style:min-width="{box.width}px"
			style:max-height="{box.height}px"
			style:translate={box.up ? '0 -100%' : undefined}
			onmousedown={(e) => (e.target as Element).tagName !== 'INPUT' && e.preventDefault()}
			{@attach place}
		>
			{#if search}
				<input
					class="w-full shrink-0 border-b bg-transparent px-3.5 py-2.5 outline-none placeholder:text-muted"
					type="text"
					role="combobox"
					placeholder="Search"
					aria-label="Search {label.toLowerCase()}"
					aria-expanded="true"
					aria-controls="{id}-list"
					aria-activedescendant={shown.length ? `${id}-${active}` : undefined}
					autocomplete="off"
					autocapitalize="off"
					spellcheck="false"
					bind:value={query}
					oninput={() => {
						active = 0;
						list?.scrollTo(0, 0);
					}}
					onkeydown={key}
					{@attach focusSearch}
				/>
			{/if}
			<div bind:this={list} id="{id}-list" role="listbox" aria-label={label} class="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1">
			{#each shown as o, i (o.value)}
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<div
					id="{id}-{i}"
					role="option"
					tabindex="-1"
					aria-selected={o.value === value}
					class={['flex min-h-10 cursor-pointer items-center justify-between gap-4 rounded-md px-2.5 py-1.5 leading-snug', i === active && 'bg-tint']}
					onpointermove={(e) => e.pointerType === 'mouse' && (active = i)}
					onclick={() => choose(i)}
				>
					{o.label}
					{#if o.value === value}
						<svg class="shrink-0" width="12" height="10" viewBox="0 0 12 10" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
							<path d="M1 5L4.5 8.5L11 1" />
						</svg>
					{/if}
				</div>
			{:else}
				<p class="px-2.5 py-2 text-muted">Nothing matches.</p>
			{/each}
			</div>
		</div>
	{/if}
</div>
