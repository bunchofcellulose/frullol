/** Writes static/card.png, the picture in the preview of a link to the site. Run it again when the number of integrals changes. */
import { readFileSync, writeFileSync } from 'node:fs';
import { draw } from '../api/_lib/card';
const total = JSON.parse(readFileSync('static/data/integrals.json', 'utf8')).length;
writeFileSync('static/card.png', draw({ q: '\\int_0^\\infty\\frac{f(ax)-f(bx)}{x}\\,dx' }, `${total.toLocaleString('en')} integrals with answers`));
