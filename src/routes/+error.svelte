<script lang="ts">
	import { page } from '$app/state';
</script>

<svelte:head><title>Frullol</title></svelte:head>
<h1>{page.status === 404 ? 'Page not found' : 'Something went wrong'}</h1>
<p class="mt-3">
	{#if page.status !== 404}{page.error?.message}. Reload the page to try again.{/if}
	<a class="link" href="/">Go to practice</a>
</p>
