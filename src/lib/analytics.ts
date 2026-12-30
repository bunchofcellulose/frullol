/** Google Analytics measurement ID, G-XXXXXXXXXX. Nothing is loaded while it is empty. */
export const ID: string = 'G-ZMQB3MKFR0';

/** Counts visits on the live site only. Google's script follows moves between pages by itself. */
export function analytics() {
	if (!ID || location.hostname !== 'frullol.vercel.app') return;
	const w = window as unknown as { dataLayer: unknown[] };
	w.dataLayer ??= [];
	// Google's script expects the arguments object itself, not an array.
	function gtag(..._: unknown[]) {
		// eslint-disable-next-line prefer-rest-params
		w.dataLayer.push(arguments);
	}
	gtag('js', new Date());
	gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
	const s = document.createElement('script');
	s.async = true;
	s.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
	document.head.append(s);
}
