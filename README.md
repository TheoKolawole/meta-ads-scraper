# Meta Ads Library Scraper

Small Node.js + TypeScript project that scrapes ads from the Meta (Facebook) Ads Library, stores them locally as JSON grouped per page, and supports incremental syncs.

This repository contains a minimal, testable implementation of two main operations:

- `initialSync(url: string, max?: number)` — scrape all ads for a Meta Ads Library URL and save them into a local JSON "database" grouped by `page_id`.
- `incrementalSync(pageId: string)` — fetch new/updated ads since the last sync and update the local JSON for the given `page_id`.

## Project layout

- `src/core/puppeteer/capture.ts` — Puppeteer helper to visit an Ads Library URL and capture ad-like JSON responses (heuristic-based).
- `src/core/storage/fsStorage.ts` — simple file-based storage utilities. Data saved under `data/pages/<pageId>/ads.json`.
- `src/core/scraper/initialSync.ts` — implementation of `initialSync`.
- `src/core/scraper/incrementalSync.ts` — implementation of `incrementalSync`.
- `tests/` — unit tests that mock the network capture to validate behavior and detect API changes.

## Install

This repository uses Node and npm. On Windows PowerShell:

```powershell
npm install
```

Notes:

- Puppeteer will be installed and will download a Chromium binary by default. If you want to avoid the download in CI, consider setting environment variables or installing `puppeteer-core` and providing your own Chromium.

## Build

# Meta Ads Library Scraper

Lightweight Node.js + TypeScript project that scrapes ads from the Meta (Facebook) Ads Library, stores results locally as JSON grouped per page, and supports incremental syncs.

This repository contains a small, testable implementation of two main operations:

- `initialSync(url: string, max?: number)` — visit an Ads Library URL, capture ad JSON responses, and save ads grouped by `page_id`.
- `incrementalSync(pageId: string)` — fetch recently changed/new ads for a page and upsert them into the local JSON store.

This README documents how to install, run, test, and configure the project.

## Quick start

Prereqs

- Node.js (recommended 18 or 20)
- npm

Install dependencies:

```powershell
npm install
```

Run the unit tests (capture is mocked so tests do not require a browser):

```powershell
npm test
```

## Build

Compile TypeScript sources to `dist/`:

```powershell
npm run build
```

## CLI usage

A tiny CLI entrypoint is provided. You can run it in development (via `ts-node`) or from the compiled `dist/` bundle.

Development (ts-node)

```powershell
# dev: run the CLI with the `initial` subcommand
npm run dev -- initial "<ADS_LIBRARY_URL>" [max]

# example: fetch up to 10 ads from a page
npm run dev -- initial "https://www.facebook.com/ads/library/?view_all_page_id=282592881929497" 10
```

After build (compiled JS)

```powershell
npm run build
node dist/index.js initial "<ADS_LIBRARY_URL>" [max]

# example
node dist/index.js initial "https://www.facebook.com/ads/library/?view_all_page_id=282592881929497" 10
```

Notes

- The `max` parameter is optional and limits the number of ads captured per page.
- The CLI currently supports the `initial` command. You can call functions directly (see "Programmatic usage").

## Programmatic usage

You can import and call the functions directly from `dist/` (after build) or from the TypeScript sources in development.

Example (node + dist):

```powershell
node -e "(async ()=>{ const { initialSync } = await import('./dist/core/scraper/initialSync.js'); console.log(await initialSync('https://www.facebook.com/ads/library/?view_all_page_id=282592881929497', 5)); })()"
```

Example (ts-node/dev):

```powershell
npx ts-node -e "(async ()=>{ const { incrementalSync } = await import('./src/core/scraper/incrementalSync'); console.log(await incrementalSync('282592881929497')); })()"
```

## Storage and configuration

By default the project writes per-page JSON files under the `data/pages` directory inside the project root. Each page gets a folder: `data/pages/<pageId>/ads.json`.

You can override the storage directory with either an environment variable or programmatically:

- Environment variable: `META_ADS_DATA_DIR` — set this to an absolute path (or relative path resolved against the CWD) and the scraper will use that directory for per-page storage.

PowerShell example:

```powershell
$env:META_ADS_DATA_DIR = 'C:\temp\meta-ads-data'
npm run dev -- initial "https://www.facebook.com/ads/library/?view_all_page_id=282592881929497" 5
```

- Programmatic (in tests or scripts)

```ts
import { setDataDir } from './src/core/storage/fsStorage';
setDataDir(path.join(__dirname, 'tmp-data'));
```

Storage format

Each `ads.json` follows this shape:

```json
{
	"page_id": "<pageId>",
	"ads": [{ "ad_id": "<adId>", "page_id": "<pageId>", "is_active": true, "end_date": null, "...": "other fields" }],
	"last_synced": "2025-12-04T...Z"
}
```

The storage `upsertAds` function merges incoming ads by `ad_id` (new records are added; existing records are merged/updated).

## Puppeteer & running live scrapes

The capture implementation uses Puppeteer to open the Ads Library page and heuristically collect JSON/XHR responses that look like ads. Running the scraper against live pages will launch a browser.

Chromium / Chrome binary

- On first install Puppeteer typically downloads a Chromium binary. If a browser binary is not available the CLI will fail with an error like "Could not find Chrome".
- To install the browser used by Puppeteer, run:

```powershell
npx puppeteer browsers install chrome
```

- Alternatively, you can configure CI to provide a Chrome/Chromium binary and adjust Puppeteer launch options (e.g., `--no-sandbox`) for container environments.

Important

- Running the live scraper against Facebook may violate their terms of service. Only run this code against pages you are authorized to scrape and respect robots/terms. This repo is educational and for small-scale, lawful use only.

## Error handling and reliability

The code includes basic timeout handling and safe cleanup of the browser process. For production use consider adding:

- retries and exponential backoff on network/timeouts
- proxy support and rate limiting
- improved selection of GraphQL request names instead of broad heuristics

## Tests

Unit tests are written with Jest and mock the Puppeteer capture function so tests don't require a browser. Run them with:

```powershell
npm test
```

The tests cover basic behavior: initial sync, incremental sync, `upsertAds` merging, and deduplication.

## Troubleshooting

Common issues

- "Cannot find module 'path'" or other TypeScript type errors: ensure `@types/node` is installed. (This project has `@types/node` in devDependencies.)
- Puppeteer cannot find Chromium/Chrome: install with `npx puppeteer browsers install chrome` or provide a local Chrome binary in your environment.
- If Jest fails with CLI loader errors, try removing `node_modules` and `package-lock.json` then reinstalling:

```powershell
Remove-Item -Recurse -Force node_modules,package-lock.json
npm install
```

## Development ideas / next steps

- Improve capture to target Ads Library GraphQL operations specifically.
- Add rate limiting, retries, and proxy support.
- Add a nicer CLI (commander/yargs) and progress output.
- Add GitHub Actions workflow (Node 18) to run tests and build in CI.

---

If you'd like, I can add a small example script, a GitHub Actions workflow, or patch the capture code to accept an explicit `PUPPETEER_EXECUTABLE_PATH` environment variable so you can point to an existing Chrome binary. Tell me which and I will implement it.
