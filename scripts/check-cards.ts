/** Makes the preview card of every integral, to find any that cannot be typeset. With numbers as arguments, writes those to a folder. */
import { readFileSync, writeFileSync } from 'node:fs';
import { card } from '../api/_lib/card';
import { find } from '../api/_lib/integral';
const [dir, ...ns] = process.argv.slice(2);
if (ns.length) for (const n of ns) writeFileSync(`${dir}/${n}.png`, card(find(n)!));
else {
	const total = JSON.parse(readFileSync('static/data/integrals.json', 'utf8')).length;
	const [part, parts] = (dir ?? '0/1').split('/').map(Number);
	let bad = 0;
	for (let n = 1 + part; n <= total; n += parts)
		try {
			card(find(String(n))!);
		} catch (e) {
			bad++;
			console.log(n, (e as Error).message.slice(0, 200));
		}
	console.log(`part ${part}: ${bad} bad`);
	if (bad) process.exitCode = 1;
}
