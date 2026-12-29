<script lang="ts">
	import { onMount } from 'svelte';
	import { centre } from '$lib/centre';
	import Keys from '$lib/Keys.svelte';
	import Question from '$lib/Question.svelte';
	import SaveButton from '$lib/SaveButton.svelte';
	import Sources from '$lib/Sources.svelte';
	import Tools from '$lib/Tools.svelte';
	import { link } from '$lib/data';
	import { clock, ratingOf, SETTLING } from '$lib/rating';
	import { store } from '$lib/store.svelte';

	$effect(() => {
		if (store.cur === null || !store.started) store.ready();
	});

	let now = $state(Date.now());
	onMount(() => {
		const t = setInterval(() => (now = Date.now()), 250);
		return () => clearInterval(t);
	});

	let tools = $state<ReturnType<typeof Tools>>();
	const n = $derived(store.cur ?? 1);
	const last = $derived(store.actions.at(-1));

	// Swiping. The integral follows the pointer. Once it is let go far enough, a copy of it carries on
	// off the page while the next one is already in place underneath, so nothing waits for an animation.
	type Way = 'solved' | 'failed' | 'skip';
	type Gone = { id: number; n: number; shown: boolean; way: Way; x: number; y: number };
	const FAR = 56;
	let start: { x: number; y: number; id: number; card: boolean } | null = null;
	/** Recent pointer positions, for the speed when it is let go. */
	let trail: { x: number; y: number; t: number }[] = [];
	let dx = $state(0);
	let dy = $state(0);
	let dragging = $state(false);
	let returning = $state(false);
	let gone = $state.raw<Gone[]>([]);
	/** Counts the swipes, so the first integral appears at once and later ones ease in. */
	let id = $state(0);

	/** Thumbs swipe sideways in an arc, so a slanted swipe counts as sideways up to about 55 degrees. */
	const way = (x: number, y: number): Way | null =>
		Math.abs(x) * 1.4 >= Math.abs(y) ? (x > 0 ? 'solved' : x < 0 ? 'failed' : null) : y < 0 ? 'skip' : null;
	const heading = $derived(dragging ? way(dx, dy) : null);
	/** How far along the swipe is, from 0 to 1. */
	const pull = $derived(Math.min(1, Math.max(Math.abs(dx), -dy) / FAR));
	/** Letting go now would count. Phones that can give a short buzz do. */
	const armed = $derived(heading !== null && pull === 1);
	$effect(() => {
		if (armed) navigator.vibrate?.(8);
	});
	const colour = (w: Way | null) =>
		w === 'solved' ? 'var(--ok)' : w === 'failed' ? 'var(--bad)' : 'var(--muted)';
	const place = (x: number, y: number) => `translate(${x}px, ${y}px) rotate(${x * 0.02}deg)`;

	// When the page is taller than the screen (a phone on its side, a long answer), touch dragging
	// up or down has to scroll. Skipping is then done with the button.
	let height = $state(0);
	let pageHeight = $state(0);
	const scrolls = $derived(pageHeight > height + 1);

	function go(w: Way) {
		if (!store.cur) return;
		if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
			gone = [...gone.slice(-2), { id: ++id, n, shown: store.shown, way: w, x: dx, y: dy }];
		returning = dragging = false;
		dx = dy = 0;
		if (w === 'skip') store.skip();
		else store.mark(w === 'solved');
	}

	/** Carries a swiped integral off the page from where it was let go. */
	const leave = (g: Gone) => (el: HTMLElement) => {
		const far = Math.min(innerWidth * 0.6, 520);
		const x = g.way === 'solved' ? g.x + far : g.way === 'failed' ? g.x - far : g.x;
		const y = g.way === 'skip' ? g.y - Math.min(innerHeight * 0.45, 340) : g.y;
		const a = el.animate(
			[
				{ transform: place(g.x, g.y), opacity: 1 },
				{ opacity: 0.8, offset: 0.4 },
				{ opacity: 0, offset: 0.8 },
				{ transform: place(x, y), opacity: 0 }
			],
			{ duration: 650, easing: 'cubic-bezier(0.35, 0.35, 0.5, 1)', fill: 'forwards' }
		);
		a.onfinish = () => (gone = gone.filter((o) => o.id !== g.id));
		return () => a.cancel();
	};

	function down(e: PointerEvent) {
		if (start || e.button !== 0) return;
		const at = e.target as HTMLElement;
		// The buttons and links below the integral keep the mouse to themselves. A finger may start on them.
		const card = !!at.closest('[data-card]');
		if (!card && e.pointerType === 'mouse') return;
		start = { x: e.clientX, y: e.clientY, id: e.pointerId, card };
		trail = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
	}
	function move(e: PointerEvent) {
		if (!start || e.pointerId !== start.id) return;
		const x = e.clientX - start.x;
		const y = e.clientY - start.y;
		if (!dragging && Math.hypot(x, y) < 8) return;
		// Taken over only now, so that a tap still reaches the button under it.
		if (!dragging) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		dragging = true;
		returning = false;
		dx = x;
		// There is nothing below, so pulling down gives only a little.
		dy = y < 0 ? y : y * 0.15;
		const t = performance.now();
		trail = [...trail.filter((p) => t - p.t < 100), { x: e.clientX, y: e.clientY, t }];
	}
	function up(e: PointerEvent) {
		if (!start || e.pointerId !== start.id) return;
		const { card } = start;
		start = null;
		if (!dragging) return card ? store.reveal() : undefined;
		const w = way(dx, dy);
		const past = Math.max(Math.abs(dx), -dy);
		const old = trail[0];
		const ms = Math.max(1, performance.now() - old.t);
		const vx = (e.clientX - old.x) / ms;
		const vy = (e.clientY - old.y) / ms;
		const speed = w === 'solved' ? vx : w === 'failed' ? -vx : -vy;
		// Far enough and not on its way back, or a quick flick.
		if (w && ((past >= FAR && speed > -0.2) || (past > 16 && speed > 0.3))) return go(w);
		back();
	}
	function back() {
		start = null;
		returning = dragging;
		dragging = false;
		dx = dy = 0;
	}

	function key(e: KeyboardEvent) {
		if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && !start && e.key.toLowerCase() === 'z') {
			e.preventDefault();
			return store.undo();
		}
		if (e.metaKey || e.ctrlKey || e.altKey || start) return;
		if (e.key === 'ArrowRight') go('solved');
		else if (e.key === 'ArrowLeft') go('failed');
		else if (e.key === 'ArrowUp') go('skip');
		else if (e.key === 'ArrowDown') store.reveal();
		else if (e.key === ' ' && !(e.target as HTMLElement).closest('a, button')) store.reveal();
		else if (e.key.toLowerCase() === 's' && store.cur) store.toggleSaved(store.cur);
		else if (e.key.toLowerCase() === 'c') tools?.copyLatex();
		else if (e.key.toLowerCase() === 'z') store.undo();
		else return;
		e.preventDefault();
	}

	/** After a mouse click the button gives up focus, so the space bar shows the answer. */
	const press = (f: () => void) => (e: MouseEvent) => {
		if (e.detail) (e.currentTarget as HTMLElement).blur();
		f();
	};
	const signed = (d: number) => (d < 0 ? `−${-d}` : `+${d}`);
</script>

<svelte:window onkeydown={key} bind:innerHeight={height} />
<svelte:body bind:clientHeight={pageHeight} />
<svelte:head><title>Frullol</title></svelte:head>
<h1 class="sr-only">Practice</h1>

{#snippet face(n: number, shown: boolean, live: boolean)}
	<div class="stage text-[1.55rem] sm:text-[2.3rem] short:text-[1.6rem]">
		<div class="stage-side"></div>
		<div class="stage-mid"><Question {n} center min={0.45} /></div>
		<div class="stage-side">
		<div
			class="flex min-h-[3.4em] w-full flex-col items-center justify-end pt-3 text-[0.85em] text-fg short:min-h-[2.4em] short:pt-1"
			aria-live={live ? 'polite' : undefined}
		>
			{#if shown}
				<div class={['w-full', live && 'answer']}><Question {n} answer center min={0.45} /></div>
			{:else}
				<!-- Pointers are handled by the whole area, so this only acts on the keyboard. -->
				<button
					class="min-h-11 px-4 text-[1rem] text-muted"
					tabindex={live ? 0 : -1}
					onclick={(e) => e.detail === 0 && store.reveal()}>Show the answer</button
				>
			{/if}
		</div>
		</div>
	</div>
{/snippet}

{#if store.cur}
	<!-- A swipe can start anywhere below the header. A tap shows the answer only on the integral. -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class={['swipe flex flex-1 flex-col', scrolls ? 'touch-pan-y' : 'touch-none']}
		onpointerdown={down}
		onpointermove={move}
		onpointerup={up}
		onpointercancel={back}
	>
	<div
		class={['relative flex flex-1 cursor-grab flex-col select-none', dragging && 'cursor-grabbing']}
		data-card
		{@attach centre}
	>
		<div
			class={['flex flex-1 flex-col', returning && 'transition-[transform,color] duration-500 ease-[cubic-bezier(0.2,0.9,0.3,1)]']}
			style:transform={dx || dy ? place(dx, dy) : 'none'}
			style:color={heading ? `color-mix(in srgb, ${colour(heading)} ${pull * 100}%, var(--fg))` : undefined}
		>
			{#key n}<div class={['flex flex-1 flex-col', id && 'arrive']}>{@render face(n, store.shown, true)}</div>{/key}
		</div>
		{#each gone as g (g.id)}
			<div
				class="pointer-events-none absolute inset-0 flex flex-col"
				style:color={colour(g.way)}
				{@attach leave(g)}
				aria-hidden="true"
				inert
			>
				{@render face(g.n, g.shown, false)}
			</div>
		{/each}
	</div>

	{#snippet choice(w: Way, name: string)}
		<button
			class={['btn min-h-12', w === 'solved' && 'btn-ok', w === 'failed' && 'btn-bad']}
			style:background={heading === w && armed ? colour(w) : undefined}
			style:color={heading === w && armed ? 'var(--bg)' : undefined}
			onclick={press(() => go(w))}>{name}</button
		>
	{/snippet}
	<div class="num mx-auto mb-2 flex w-full max-w-lg items-baseline justify-between gap-4 max-sm:text-[0.9rem] max-sm:text-muted">
		<div class="flex min-w-0 items-baseline gap-x-4">
			<p>Rating {store.record.rating}</p>
			{#if last}
				<p class="text-[0.85rem] text-muted">
					<span class="max-sm:hidden">
						<a class="link" href={link(last.n)}>No. {last.n}</a>
						{last.kind}{last.kind === 'skipped' ? '' : last.rated ? `, ${signed(last.delta)}` : ', not rated again'}.
					</span>
					{#if last.rated}<span class={['sm:hidden', last.kind === 'solved' ? 'text-ok' : 'text-bad']}>{signed(last.delta)}</span>{/if}
					<button class="link -my-2 px-1 py-2 text-fg" onclick={press(() => store.undo())}>Undo</button>
				</p>
			{/if}
		</div>
		{#if store.showTimer}
			<p class="text-muted">{clock((store.stopped ?? Math.max(now, store.started)) - store.started)}</p>
		{/if}
	</div>
	<div class="mx-auto grid w-full max-w-lg grid-cols-3 gap-2">
		{@render choice('failed', 'Failed')}
		{@render choice('skip', 'Skip')}
		{@render choice('solved', 'Solved')}
	</div>

	<div class="mx-auto mt-2 flex w-full max-w-lg items-center justify-between gap-3 sm:items-start text-[0.85rem] text-muted sm:gap-6">
		<div class="num min-w-0 leading-snug sm:pt-[0.6rem] sm:leading-[inherit]">
			<p>
				<a class="hover:text-fg" href={link(n)}>No. {n}<span class="max-sm:hidden">, rated {ratingOf(n)}</span></a>
			</p>
			<p class="sm:hidden">Rated {ratingOf(n)}</p>
			<!-- Always two lines high, so the buttons stay where they are. On a phone the source is on the integral's page. -->
			<p class="line-clamp-2 h-[2.9em] max-sm:hidden">Source: <Sources {n} max={2} /></p>
		</div>
		<div class="-mr-2 flex shrink-0 items-center gap-1 sm:gap-2">
			<button
				class={['tool tip hidden can-hover:inline-flex', store.showKeys && 'text-fg']}
				aria-label="Keyboard shortcuts"
				data-tip="Keyboard shortcuts"
				aria-expanded={store.showKeys}
				onclick={press(() => store.toggleKeys())}
			>
				<svg width="22" height="15" viewBox="0 0 22 15" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true">
					<rect x="0.7" y="0.7" width="20.6" height="13.6" rx="2.2" />
					<path d="M4.5 4.7H4.6M8.8 4.7H8.9M13.1 4.7H13.2M17.4 4.7H17.5M6.5 10.3H15.5" stroke-width="1.7" />
				</svg>
			</button>
			<Tools bind:this={tools} {n} />
			<SaveButton {n} />
		</div>
	</div>
	{#if store.record.rated < SETTLING}
		<p class="mt-1 text-center text-[0.85rem] text-muted can-hover:hidden">
			Swipe right for solved, left for failed{scrolls ? '' : ', up to skip'}.
		</p>
	{/if}
	{#if store.showKeys}
		<div class="mx-auto mt-1 -mb-4 hidden w-full max-w-lg can-hover:block">
			<Keys
				keys={[
					[['←'], 'failed'],
					[['↑'], 'skip'],
					[['→'], 'solved'],
					[['↓'], 'answer'],
					[['S'], 'save'],
					[['C'], 'LaTeX'],
					[['Z'], 'undo']
				]}
			/>
		</div>
	{/if}
	</div>
{/if}
