<script lang="ts">
	import { claudeLink } from './claude';
	import { integrals, link } from './data';

	/** Ask Claude, copy the LaTeX, copy the link. Claude is named where there is no pointer to hover with. */
	let { n }: { n: number } = $props();

	let done = $state<{ what: 'latex' | 'link'; n: number; ok: boolean } | null>(null);
	let timer: ReturnType<typeof setTimeout> | undefined;
	async function copy(what: 'latex' | 'link') {
		let ok = true;
		try {
			await navigator.clipboard.writeText(what === 'latex' ? integrals[n - 1].q : location.origin + link(n));
		} catch {
			ok = false;
		}
		done = { what, n, ok };
		clearTimeout(timer);
		timer = setTimeout(() => (done = null), 1600);
	}
	export const copyLatex = () => copy('latex');

	const tip = (what: 'latex' | 'link', idle: string) =>
		done?.what === what && done.n === n ? (done.ok ? 'Copied' : 'Could not copy') : idle;
	const open = (what: 'latex' | 'link') => (done?.what === what && done.n === n ? '' : undefined);
	const press = (what: 'latex' | 'link') => (e: MouseEvent) => {
		if (e.detail) (e.currentTarget as HTMLElement).blur();
		copy(what);
	};
</script>

<a class="tool tip" href={claudeLink(n)} target="_blank" rel="noreferrer" data-tip="Ask Claude for a solution" aria-label="Ask Claude for a solution">
	<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true">
		<path d="M12 12 12.3 1.9M12 12 17.4 3.6M12 12 21.4 7.6M12 12 22.4 12.6M12 12 20.6 17.6M12 12 16.6 20.6M12 12 11.4 22.2M12 12 6.6 20M12 12 2.8 16.9M12 12 1.6 11.4M12 12 3.9 5.6M12 12 7.7 2.9" />
	</svg>
	<span class="can-hover:hidden" aria-hidden="true">Claude</span>
</a>
<button class="tool tip" data-tip={tip('latex', 'Copy LaTeX')} data-open={open('latex')} aria-label="Copy LaTeX" onclick={press('latex')}>
	<span class="text-[1.02rem] leading-none tracking-[-0.04em]" aria-hidden="true">T<span class="relative top-[0.22em] -mx-[0.06em]">E</span>X</span>
</button>
<button class="tool tip" data-tip={tip('link', 'Copy link')} data-open={open('link')} aria-label="Copy link" onclick={press('link')}>
	<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		<path d="M7.5 10.5a3.2 3.2 0 0 0 4.6 0l2.9-2.9a3.25 3.25 0 0 0-4.6-4.6L9.2 4.2M10.5 7.5a3.2 3.2 0 0 0-4.6 0L3 10.4A3.25 3.25 0 0 0 7.6 15l1.2-1.2" />
	</svg>
</button>
<span class="sr-only" role="status">{done ? tip(done.what, '') : ''}</span>
