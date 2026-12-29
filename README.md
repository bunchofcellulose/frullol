# Frullol

Integration bee practice. 6,767 integrals from the integration workbook.

    bun install
    bun run dev      # http://localhost:5180
    bun run check    # types
    bun test         # rating and recommendations
    bun run build    # static site in build/

`node scripts/check-tex.mjs` renders every formula. `node scripts/contrast.mjs` checks the themes.

An integral's rating is 300 × ln(its number in the workbook), to the nearest 50. The competitions' own time limits are listed in `scripts/times.mjs`, which writes them into `static/data/papers.json`. Progress is stored in the browser.
