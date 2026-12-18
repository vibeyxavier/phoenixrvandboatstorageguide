# Instructions for Cursor

This is a static directory of RV and boat storage around Phoenix. It has no framework, database or npm dependencies.

## Files
- `data/facilities.json`: every listing. This is the only place to edit facility details.
- `data/parking-rules.json`: city RV parking rules. Set `verified` to true and fill in `read` only after reading the city's own page or code. If you read a saved copy, use the date of that copy. Phoenix was read from a saved copy dated 2026-12-13. Unverified cities are never published.
- `site.config.json`: domain, site name, contact email, analytics ID and advertising settings.
- `build.mjs`: turns the data into HTML in `dist/`.
- `check.mjs`: checks links, titles and data.
- `public/`: CSS, filter script, icon and headers. These files are copied as they are.
- `dist/`: the finished site. Never edit it by hand, because the next build replaces it.

## Commands
- `npm run check` builds and tests the site. Run it after every change.
- `npm run preview` builds the site and opens a local server.

## Rules
1. Never invent facility details. Each fact must come from the facility's own website. Use `null` or an empty list when the website does not say.
2. Update `checked` to the date you read the facility's website.
3. Do not add Google ratings, Google reviews or photos copied from Google listings.
4. An area page needs at least five confirmed facilities. `MIN` in `build.mjs` enforces this. Do not lower it.
5. A paid listing must have `"sponsored": true`. The build then adds the Sponsored label and `rel="sponsored"`. Never sell a placement without both.
6. Keep one canonical domain. If the domain changes, edit `site.config.json` and rebuild.
7. Write plain copy with no dashes as punctuation and no hype.

## Data fields
- `types`: any of `covered`, `uncovered`, `enclosed`. Leave it empty if the website does not say.
- `access`: use exactly `24 hours` for round the clock access, because a filter depends on it.
- `prices`: `size`, `type` and `monthly` as a number. `type` can also be `parking` when the website does not say if it is covered.
- `area`: one of `north-phoenix`, `west-valley`, `east-valley`, `south-west-phoenix`.

## Launch tasks
1. Set `contactEmail` in `site.config.json`.
2. Confirm `domain` matches the domain that was bought, then run `npm run check`.
3. Push to a GitHub repository.
4. Deploy on Cloudflare Pages with build command `npm run build` and output folder `dist`.
5. Add the custom domain in Cloudflare Pages. Redirect `www` to the main domain.
6. Open `/robots.txt`, `/sitemap.xml`, one area page and a made up URL on the live domain. The made up URL must return the 404 page with status 404.
7. The owner adds the site to Google Search Console and submits `/sitemap.xml`.
8. If `analyticsId` is set, add a privacy page before launch.
