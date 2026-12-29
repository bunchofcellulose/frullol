import { card } from './_lib/card.js';
import { find } from './_lib/integral.js';

/** The picture in the preview of a link to an integral. */
export function GET(request: Request) {
	const url = new URL(request.url);
	const x = find(url.searchParams.get('i') ?? '');
	if (!x) return new Response('No such integral', { status: 404 });
	try {
		return new Response(card(x), {
			headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400, s-maxage=31536000' }
		});
	} catch (e) {
		console.error(e);
		return Response.redirect(new URL('/card.png', url), 302);
	}
}
