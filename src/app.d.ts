declare global {
	namespace App {
		interface PageState {
			/** how many integrals Browse has listed, so going back returns to the same place */
			rows?: number;
		}
	}
}
export {};
