<script lang="ts">
	import { ID } from '$lib/analytics';
	import { store } from '$lib/store.svelte';
	import { themes } from '$lib/themes';

	let message = $state('');
	let input: HTMLInputElement;

	function save() {
		const url = URL.createObjectURL(new Blob([store.export()], { type: 'application/json' }));
		const a = document.createElement('a');
		a.href = url;
		a.download = `frullol-${new Date().toISOString().slice(0, 10)}.json`;
		a.click();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}

	async function open() {
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		let x: any;
		try {
			x = JSON.parse(await file.text());
		} catch {
			x = null;
		}
		if (x?.v !== 1 || !Array.isArray(x.log)) {
			message = `${file.name} is not a Frullol export. Nothing was changed.`;
			return;
		}
		if (store.log.length && !confirm('Replace the progress in this browser with the file?')) return;
		store.import(x);
		message = `Imported ${store.log.length} attempts and ${store.saved.length} saved integrals.`;
	}

	function reset() {
		if (!confirm('Delete all attempts, saved integrals and mocks in this browser? This cannot be undone.'))
			return;
		store.reset();
		message = 'Progress deleted.';
	}
</script>

<svelte:head><title>Settings | Frullol</title></svelte:head>
<h1>Settings</h1>

<section class="part">
	<h2 id="theme">Theme</h2>
	<div class="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4" role="radiogroup" aria-labelledby="theme">
		{#each themes as [id, name] (id)}
			<label
				class="flex min-h-16 cursor-pointer items-end rounded-lg border bg-bg px-3 py-2 leading-tight text-fg has-checked:outline-2 has-checked:outline-offset-2 has-focus-visible:underline"
				style="outline-color: var(--ring)"
				data-theme={id === 'auto' ? undefined : id}
			>
				<input type="radio" name="theme" class="sr-only" checked={store.theme === id} onchange={() => store.setTheme(id)} />
				{name}
			</label>
		{/each}
	</div>
</section>

<section class="part">
	<h2>Timer</h2>
	<div>
		<label class="-mt-1.5 flex min-h-10 items-center gap-3">
			<input
				type="checkbox"
				class="size-4 accent-fg"
				checked={store.showTimer}
				onchange={(e) => store.setTimer(e.currentTarget.checked)}
			/>
			Show the timer while practising
		</label>
		<p class="text-muted">Times are saved either way. They do not affect your rating.</p>
	</div>
</section>

<section class="part">
	<h2>Android widget</h2>
	<div>
		<p class="max-w-[36rem]">
			An integral on your Home screen, with a new one every four hours. Tap it to open it here. Resize it to one row
			tall and as wide as you like. It needs the Claude app and Android 12 or later.
		</p>
		<img src="/widget.svg" alt="The widget, one integral in a single row" width="269" height="99" class="mt-3 h-auto max-w-full rounded-3xl border" />
		<div class="mt-3"><a class="btn" href="https://claude.ai/artifact/FenQ8qGzYt44EB7hfvQhhT">Get the widget</a></div>
	</div>
</section>

<section class="part">
	<h2>Your data</h2>
	<div>
		<p class="max-w-[36rem]">
			Your progress is stored in this browser only. Export it to keep a copy or move it to another device.
			{#if ID}Visits are counted with Google Analytics.{/if}
		</p>
		<div class="mt-3 flex flex-wrap gap-2">
			<button class="btn" onclick={save}>Export</button>
			<button class="btn" onclick={() => input.click()}>Import</button>
			<button class="btn text-bad" onclick={reset}>Delete progress</button>
		</div>
		<input bind:this={input} type="file" accept="application/json,.json" class="hidden" onchange={open} />
		<p class="mt-3" role="status">{message}</p>
	</div>
</section>
