import { loadData } from '$lib/data';
import { store } from '$lib/store.svelte';

export const ssr = false;
export const prerender = false;

export const load = async ({ fetch }) => {
	await loadData(fetch);
	store.init();
};
