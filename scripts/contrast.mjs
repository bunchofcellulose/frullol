// Checks that text colours reach 4.5:1 on each theme's background, and on the tinted buttons.
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../src/app.css', import.meta.url), 'utf8');
const lum = (h) => {
	const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const mix = (a, b, p) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * p + parseInt(b.slice(i, i + 2), 16) * (1 - p)).toString(16).padStart(2, '0')).join('');
const ratio = (a, b) => {
	const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
	return (x + 0.05) / (y + 0.05);
};
let bad = 0;
const check = (theme, what, a, b) => {
	const c = ratio(a, b);
	if (c < 4.5) { bad++; console.log(theme, what, c.toFixed(2)); }
};
for (const m of css.matchAll(/\[data-theme='([\w-]+)'\] \{([^}]*)\}/g)) {
	const v = Object.fromEntries([...m[2].matchAll(/--(\w+): (#\w{6})/g)].map((x) => [x[1], x[2]]));
	for (const k of ['fg', 'muted', 'ok', 'bad']) {
		check(m[1], k, v[k], v.bg);
	}
	for (const k of ['ok', 'bad'])
		for (const p of [0.11, 0.15]) check(m[1], `${k} button ${p}`, mix(v[k], v.fg, 0.66), mix(v[k], v.bg, p));
	check(m[1], 'list row', v.fg, mix(v.fg, v.bg, 0.06));
}
console.log(bad ? `${bad} below 4.5` : 'all themes pass');
process.exit(bad ? 1 : 0);
