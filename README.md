# Phoenix RV & Boat Storage Guide

25 facilities on 9 pages, rebuilt from the webdesign.so export. Every listing was checked against the facility's own website on December 18, 2026.

## Put it live with Cursor
1. Unzip this folder and open it in Cursor.
2. The domain is already set to phoenixrvandboatstorageguide.com. Add your contact email in `site.config.json`.
3. Paste this into Cursor's agent:

> Read AGENTS.md. Run `npm run check` and fix anything that fails. Then create a Git repository, push it to my GitHub, and walk me through deploying it on Cloudflare Pages with my domain. Stop and ask me before anything that needs my login or payment. After it is live, do the checks in the Launch tasks section.

## Put it live without Cursor
Upload everything inside `dist/` to Cloudflare Pages. If you change the domain, run `npm run check` first so the page addresses update.

## Before you sell placements
Confirm prices and details with each facility by phone. Set `"sponsored": true` only on paid listings.
