import { error } from '@sveltejs/kit';
import { TOTAL } from '$lib/rating';

export const load = ({ params }) => {
	const n = Number(params.n);
	if (!Number.isInteger(n) || n < 1 || n > TOTAL) error(404, 'Not found');
	return { n };
};
