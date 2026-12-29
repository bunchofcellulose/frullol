import { loadData } from '$lib/data';

export const ssr = false;
export const prerender = false;

export const load = async ({ fetch }) => {
	await loadData(fetch);
};
