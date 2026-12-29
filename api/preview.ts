import { find } from './_lib/integral.js';

const safe = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** What the link to an integral returns to apps that are making a preview of it. Browsers get the site itself (see vercel.json). */
export function GET(request: Request) {
	const url = new URL(request.url);
	const x = find(url.searchParams.get('i') ?? '');
	if (!x) return new Response('No such integral', { status: 404 });
	const site = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? url.host}`;
	const title = `Integral No. ${x.n}`;
	const text = `Rated ${x.rating}.${x.source ? ` From ${x.source}.` : ''}`;
	const image = `${site}/api/card?i=${x.slug}`;
	return new Response(
		`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title} | Frullol</title>
<meta name="description" content="${safe(text)}">
<link rel="canonical" href="${site}/i/${x.slug}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Frullol">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${safe(text)}">
<meta property="og:url" content="${site}/i/${x.slug}">
<meta property="og:image" content="${image}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${safe(x.q)}">
<meta name="twitter:card" content="summary_large_image">
</head>
<body><h1>${title}</h1><p>${safe(text)}</p><img src="${image}" alt="${safe(x.q)}"></body>
</html>`,
		{ headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600, s-maxage=86400' } }
	);
}
