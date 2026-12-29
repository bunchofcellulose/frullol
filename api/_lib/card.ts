import { Resvg } from '@resvg/resvg-js';
import { liteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor.js';
import { RegisterHTMLHandler } from 'mathjax-full/js/handlers/html.js';
import { TeX } from 'mathjax-full/js/input/tex.js';
import { AllPackages } from 'mathjax-full/js/input/tex/AllPackages.js';
import { mathjax } from 'mathjax-full/js/mathjax.js';
import { SVG } from 'mathjax-full/js/output/svg.js';
import { join } from 'node:path';

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const doc = mathjax.document('', {
	InputJax: new TeX({
		packages: AllPackages.filter((p) => p !== 'bussproofs'),
		macros: { argmax: '\\operatorname*{arg\\,max}', argmin: '\\operatorname*{arg\\,min}', fint: '\\mathop{\\rlap{\\,-}\\int}' }
	}),
	OutputJax: new SVG({ fontCache: 'none' })
});

const W = 1200;
const H = 630;
const [BG, FG, MUTED] = ['#111111', '#eeeeee', '#9a9a9a'];

/** One formula as SVG, at most `w` by `h` and at most `ex` pixels to the ex, centred at (W/2, y). */
function formula(tex: string, w: number, h: number, ex: number, y: number, color: string) {
	const el = adaptor.firstChild(doc.convert(tex, { display: true })) as never;
	const svg = adaptor.outerHTML(el);
	if (svg.includes('data-mjx-error')) throw new Error(`Cannot typeset ${tex}`);
	const width = parseFloat(adaptor.getAttribute(el, 'width'));
	const height = parseFloat(adaptor.getAttribute(el, 'height'));
	const k = Math.min(w / width, h / height, ex);
	return svg
		.replace(/ width="[^"]*"/, ` x="${W / 2 - (width * k) / 2}" y="${y - (height * k) / 2}" width="${width * k}"`)
		.replace(/ height="[^"]*"/, ` height="${height * k}"`)
		.replace(/currentColor/g, color);
}

/** Text with maths between dollar signs, as one formula. */
const mixed = (s: string) =>
	s
		.split('$')
		.map((part, k) => (k % 2 ? part : part && `\\text{${part}}`))
		.join('');

export const card = (x: { n: number; rating: number; q: string; c?: string }) => draw(x, `No. ${x.n}, rated ${x.rating}`);

/** The picture: a formula, a condition under it, the site's name at the bottom left and `note` at the right. */
export function draw(x: { q: string; c?: string }, note: string): Uint8Array<ArrayBuffer> {
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="${W}" height="${H}" fill="${BG}"/>
${formula(x.q, W - 160, x.c ? 270 : 320, 27, x.c ? 250 : 275, FG)}
${x.c ? formula(mixed(x.c), W - 200, 60, 14, 440, MUTED) : ''}
<g font-family="Libertinus Serif" font-size="36">
<svg x="70" y="528" width="24" height="48" viewBox="8 0 16 32" fill="none" stroke="${FG}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 7.2C22.3 4.6 20.8 3.3 19 3.3C15.6 3.3 15.9 8.5 16 16C16.1 23.5 16.4 28.7 13 28.7C11.2 28.7 9.7 27.4 9.5 24.8M11.5 13H20.5"/></svg>
<text x="108" y="563" fill="${FG}">Frullol</text>
<text x="${W - 70}" y="563" text-anchor="end" fill="${MUTED}">${note}</text>
</g>
</svg>`;
	return new Uint8Array(
		new Resvg(svg, {
			font: { fontFiles: [join(process.cwd(), 'api/_lib/libertinus.ttf')], loadSystemFonts: false, defaultFontFamily: 'Libertinus Serif' }
		})
			.render()
			.asPng()
	);
}
