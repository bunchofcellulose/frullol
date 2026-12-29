import { error } from '@sveltejs/kit';
import { fromLink } from '$lib/data';

export const load = async ({ params, parent }) => {
	await parent();
	const n = fromLink(params.n);
	if (!n) error(404, 'Not found');
	return { n };
};
