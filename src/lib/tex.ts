import katex from 'katex';
import { macros } from './macros.js';

const cache = new Map<string, string>();

export function tex(s: string): string {
	let h = cache.get(s);
	if (h === undefined) {
		h = katex.renderToString('\\displaystyle ' + s, {
			macros: { ...macros },
			throwOnError: false,
			strict: 'ignore'
		});
		if (cache.size > 2000) cache.clear();
		cache.set(s, h);
	}
	return h;
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Plain text with maths between dollar signs. */
export const mixed = (s: string) =>
	s
		.split('$')
		.map((p, i) =>
			i % 2 ? katex.renderToString(p, { macros: { ...macros }, throwOnError: false, strict: 'ignore' }) : escape(p)
		)
		.join('');
