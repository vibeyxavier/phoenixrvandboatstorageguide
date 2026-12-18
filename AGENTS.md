# Instructions for Cursor

This is a static directory of RV and boat storage around Phoenix. It has no framework, database or npm dependencies.

## Files
- `data/facilities.json`: every listing. This is the only place to edit facility details.
- `site.config.json`: domain, site name, contact email, analytics ID and advertising settings.
- `build.mjs`: turns the data into HTML in `dist/`.
- `check.mjs`: checks links, titles and data.
- `worker/index.js`: redirects www to the main domain and serves `dist/`. Configured in `wrangler.json`.
- `public/track.js`: call, website, directions, correction and filter click events. Loaded only when `analyticsId` is set.
- `public/`: CSS, scripts, icon, share image and headers. These files are copied as they are.
- `dist/`: the finished site. Never edit it by hand, because the next build replaces it.

## Commands
- `npm run check` builds and tests the site. Run it after every change.
- `npm run preview` builds the site and opens a local server.

## Rules
1. Never invent facility details. Each fact must come from the facility's own website. Use `null` or an empty list when the website does not say.
2. Update `checked` to the date you read the facility's website.
3. Do not add Google ratings, Google reviews or photos copied from Google listings.
4. An area page needs at least five confirmed facilities. `MIN` in `build.mjs` enforces this. Do not lower it. The 24 hour page stays out of search until it has that many.
5. A paid listing must have `"sponsored": true`. The build then adds the Sponsored label and `rel="sponsored"`. Never sell a placement without both.
6. Keep one canonical domain. If the domain changes, edit `site.config.json` and rebuild.
7. Write plain copy with no dashes as punctuation and no hype.

## Data fields
- `types`: any of `covered`, `uncovered`, `enclosed`. Leave it empty if the website does not say.
- `access`: use exactly `24 hours` for round the clock access, because a filter depends on it.
- `prices`: `size`, `type` and `monthly` as a number. `type` can also be `parking` when the website does not say if it is covered.
- `area`: one of `north-phoenix`, `west-valley`, `east-valley`, `south-west-phoenix`.

## Operating rules
- Deploys, DNS changes, emails, posts, spending and Search Console submissions need the owner's approval.
- Never add invented reviews, bought ranking links, fake clicks, fake addresses or copied photos.
- Review dates: January 17, February 16 and March 18, 2027.

## Still to do by the owner
1. Turn on Cloudflare Email Routing so the contact address receives mail.
2. Create a Google Analytics property, put its ID in `analyticsId` and rebuild. Turn off "Site search" under enhanced measurement. The privacy page updates itself.
3. Verify the domain in Google Search Console and submit `/sitemap.xml`.
