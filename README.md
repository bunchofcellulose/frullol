# Frullol

Integration bee practice. 6,767 integrals from the integration workbook. https://frullol.vercel.app

## Android widget

<img src="static/widget.svg" alt="The widget, one integral in a single row" width="269">

An integral on your Home screen, with a new one every four hours. Tap it to open it in Frullol. Resize it to one row tall and as wide as you like. It needs the Claude app and Android 12 or later: open [the widget](https://claude.ai/artifact/FenQ8qGzYt44EB7hfvQhhT) on your phone and tap Add to home screen. Its source is in `widget/`.

## Development

    bun install
    bun run dev      # http://localhost:5180
    bun run check    # types
    bun test         # rating and recommendations
    bun run build    # static site in build/

`node scripts/check-tex.mjs` renders every formula. `node scripts/contrast.mjs` checks the themes. `bun scripts/check-cards.ts` makes the preview card of every integral, and `bun scripts/site-card.ts` writes the one for the site. The cards of shared links come from `api/`.

The integrals are in order of difficulty. With `a` easier and `b` harder ones, an integral's rating is about 1736 + 300 × ln(a / b), to the nearest 50 (`src/lib/rating.ts`). The competitions' own time limits are listed in `scripts/times.mjs`, which writes them into `static/data/papers.json`. Progress is stored in the browser.
