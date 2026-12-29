<script lang="ts">
	import { START, type Point } from './rating';

	let { history }: { history: Point[] } = $props();

	const H = 240;
	const pad = { l: 46, r: 14, t: 12, b: 28 };
	let W = $state(600);
	let at = $state<number | null>(null);

	const pts = $derived([START, ...history.map((p) => p.rating)]);
	const step = $derived.by(() => {
		const span = Math.max(...pts) - Math.min(...pts);
		return [50, 100, 200, 500, 1000].find((s) => span / s <= 4) ?? 1000;
	});
	const lo = $derived(Math.floor(Math.min(...pts) / step) * step);
	const hi = $derived(Math.max(lo + step, Math.ceil(Math.max(...pts) / step) * step));
	const ticks = $derived(Array.from({ length: (hi - lo) / step + 1 }, (_, i) => lo + i * step));
	const x = (i: number) => pad.l + ((W - pad.l - pad.r) * i) / (pts.length - 1);
	const y = (r: number) => pad.t + ((H - pad.t - pad.b) * (hi - r)) / (hi - lo);
	const path = $derived(pts.map((r, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(r).toFixed(1)}`).join(''));
	const p = $derived(at ? history[at - 1] : null);

	function move(e: PointerEvent) {
		const box = (e.currentTarget as Element).getBoundingClientRect();
		const i = Math.round(((e.clientX - box.left - pad.l) / (W - pad.l - pad.r)) * (pts.length - 1));
		at = Math.min(pts.length - 1, Math.max(0, i));
	}
	const date = (t: number) => new Date(t).toLocaleDateString(undefined, { dateStyle: 'medium' });
</script>

<div class="num relative" bind:clientWidth={W}>
	<svg
		width={W}
		height={H}
		role="img"
		aria-label="Rating after each of {history.length} rated integrals, now {pts.at(-1)}"
		onpointermove={move}
		onpointerdown={move}
		onpointerleave={() => (at = null)}
		class="block touch-pan-y"
	>
		{#each ticks as t (t)}
			<line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="var(--line)" />
			<text x={pad.l - 8} y={y(t) + 4} text-anchor="end" font-size="13" fill="var(--muted)">{t}</text>
		{/each}
		<text x={pad.l} y={H - 6} font-size="13" fill="var(--muted)">0</text>
		<text x={W - pad.r} y={H - 6} text-anchor="end" font-size="13" fill="var(--muted)"
			>{history.length} rated</text
		>
		{#if at !== null}
			<line x1={x(at)} x2={x(at)} y1={pad.t} y2={H - pad.b} stroke="var(--muted)" />
		{/if}
		<path d={path} fill="none" stroke="var(--fg)" stroke-width="2" stroke-linejoin="round" />
		{#if at !== null}
			<circle cx={x(at)} cy={y(pts[at])} r="4.5" fill="var(--fg)" stroke="var(--bg)" stroke-width="2" />
		{/if}
	</svg>
	{#if at !== null}
		<div
			class="pointer-events-none absolute top-0 rounded-lg bg-tint px-3 py-1 text-[0.85rem] whitespace-nowrap"
			style:left="{x(at)}px"
			style:transform="translateX({x(at) > W / 2 ? 'calc(-100% - 10px)' : '10px'})"
		>
			<div>Rating {pts[at]}</div>
			<div class="text-muted">
				{#if p}No. {p.n} {p.ok ? 'solved' : 'failed'}, {date(p.at)}{:else}Start{/if}
			</div>
		</div>
	{/if}
</div>
