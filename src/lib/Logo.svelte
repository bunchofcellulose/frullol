<script lang="ts">
	let { size = 24 }: { size?: number } = $props();
</script>

<!-- An integral sign with a crossbar, so it also reads as an f. -->
<svg
	width={size * 0.5}
	height={size}
	viewBox="8 0 16 32"
	fill="none"
	stroke="currentColor"
	stroke-width="2"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	<path
		d="M22.5 7.2C22.3 4.6 20.8 3.3 19 3.3C15.6 3.3 15.9 8.5 16 16C16.1 23.5 16.4 28.7 13 28.7C11.2 28.7 9.7 27.4 9.5 24.8M11.5 13H20.5"
	/>
</svg>
