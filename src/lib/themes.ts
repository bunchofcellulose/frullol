/** Colours live in app.css under the same ids. */
export const themes = [
	['auto', 'Same as device'],
	['white', 'White'],
	['dark', 'Dark'],
	['sepia', 'Sepia'],
	['solarized-light', 'Solarized light'],
	['solarized-dark', 'Solarized dark'],
	['gruvbox-light', 'Gruvbox light'],
	['gruvbox-dark', 'Gruvbox dark'],
	['catppuccin-latte', 'Catppuccin Latte'],
	['catppuccin-mocha', 'Catppuccin Mocha'],
	['rose-pine-dawn', 'Rosé Pine Dawn'],
	['rose-pine', 'Rosé Pine'],
	['nord', 'Nord'],
	['dracula', 'Dracula'],
	['tokyo-night', 'Tokyo Night'],
	['one-dark', 'One Dark'],
	['everforest', 'Everforest']
] as const;

export function applyTheme(id: string) {
	if (id === 'auto') delete document.documentElement.dataset.theme;
	else document.documentElement.dataset.theme = id;
}
