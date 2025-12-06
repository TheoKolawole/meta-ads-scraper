/*
 * src/cli/runInitial.ts
 *
 * Purpose: Thin CLI wrapper that calls `initialSync` with the provided URL and
 * optional max limit. Intended for simple command-line invocation during
 * development (via `ts-node`) or when run from the compiled `dist` bundle.
 *
 * Inputs:
 *  - url: Ads Library URL
 *  - max: optional maximum number of ads to capture per page
 */
import { initialSync } from '../core/scraper/initialSync.js';

export async function runInitialCli(url: string, max?: number) {
	console.log('Running initial sync', { url, max });
	if (!url) throw new Error('url is required');
	const res = await initialSync(url, max);
	console.log('initialSync result:', res);
	return res;
}
