<script lang="ts">
	import 'katex/dist/katex.min.css';
	import '@fontsource/libertinus-serif/latin-400.css';
	import '@fontsource/libertinus-serif/latin-ext-400.css';
	import '../app.css';
	import { onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { analytics } from '$lib/analytics';
	import FieldError from '$lib/FieldError.svelte';
	import Logo from '$lib/Logo.svelte';
	import { store } from '$lib/store.svelte';

	let { children } = $props();
	const links = [
		['/', 'Practice'],
		['/browse', 'Browse'],
		['/mock', 'Mock'],
		['/stats', 'Stats'],
		['/reference', 'Reference'],
		['/sources', 'Sources'],
		['/settings', 'Settings']
	];
	let open = $state(false);
	onMount(analytics);
	afterNavigate(() => (open = false));
	const here = (href: string) =>
		href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href);
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (open = false)} />
<FieldError />

{#snippet items(cls: string)}
	{#each links as [href, name] (href)}
		<a
			{href}
			class={[cls, 'hover:text-fg', !here(href) && 'text-muted']}
			aria-current={here(href) ? 'page' : undefined}
			onclick={() => (open = false)}>{name}</a
		>
	{/each}
	<a href="https://github.com/bunchofcellulose/frullol" class={[cls, 'text-muted hover:text-fg']}>GitHub</a>
{/snippet}

<!-- Clipped so that an integral swiped off the side does not make the page scroll. -->
<div class="flex min-h-dvh flex-col overflow-clip">
	<header class="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-2 sm:px-8 sm:py-4 short:py-1">
		<a href="/" class="flex items-center gap-2 py-1 text-[1.35rem]"><Logo size={28} />Frullol</a>
		<nav class="hidden gap-x-4 md:flex lg:gap-x-6" aria-label="Pages">{@render items('py-2')}</nav>
		<button
			class="-mr-3 min-h-11 px-3 md:hidden"
			aria-expanded={open}
			aria-controls="menu"
			onclick={() => (open = !open)}>{open ? 'Close' : 'Menu'}</button
		>
		{#if open}
			<nav
				id="menu"
				class="absolute inset-x-0 top-full grid h-[calc(100dvh-100%)] content-start overflow-y-auto bg-bg px-5 pt-2 pb-8 text-[1.6rem] sm:px-8 md:hidden short:grid-cols-2 short:text-[1.3rem]"
				aria-label="Pages"
			>
				{@render items('py-2')}
			</nav>
		{/if}
	</header>
	{#if !store.stored}
		<p class="px-5 py-2 text-center text-bad">
			This browser is not letting the site store data, so your progress will be lost when you close it.
		</p>
	{/if}
	<main class="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 pt-2 pb-5 sm:px-8 sm:pt-6 sm:pb-10 short:pt-0 short:pb-4" inert={open}>
		{@render children()}
	</main>
</div>
