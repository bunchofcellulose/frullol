import { error } from '@sveltejs/kit';

export const load = async ({ fetch }) => {
	const r = await fetch('/data/reference.json');
	if (!r.ok) error(500, 'Could not load the page data');
	return { sections: await r.json() };
};
