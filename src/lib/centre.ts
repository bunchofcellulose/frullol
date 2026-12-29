/** How far down the page the integral sits. A little above the middle looks better than the exact middle. */
const AT = 0.43;

/**
 * Places the integral in `el` by the height of the page rather than the height of `el`.
 * Sets --lift, the space above that makes up for the larger block below. See .stage in app.css.
 */
export function centre(el: HTMLElement) {
	const measure = () => {
		// Measured without the lift, which could otherwise make the page taller and so change its own size.
		el.style.setProperty('--lift', '0px');
		const stage = el.matches('.stage') ? el : el.querySelector('.stage');
		if (!stage) return;
		const r = el.getBoundingClientRect();
		const lift = 2 * (AT * document.body.offsetHeight - r.top - scrollY) - r.height;
		// No more than the empty space there is, so the page never grows.
		const [top, bottom] = [...stage.querySelectorAll<HTMLElement>(':scope > .stage-side')];
		const room = top.offsetHeight + bottom.offsetHeight - ((bottom.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0);
		el.style.setProperty('--lift', `${Math.max(0, Math.min(lift, room))}px`);
	};
	measure();
	const watch = new ResizeObserver(measure);
	watch.observe(el);
	watch.observe(document.body);
	return () => watch.disconnect();
}
