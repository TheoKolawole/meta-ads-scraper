#!/usr/bin/env node
/*
 * src/index.ts
 *
 * Purpose: Minimal CLI entrypoint for the scraper. Supports a single `initial`
 * command that accepts an Ads Library URL and an optional max limit. This file
 * delegates to `src/cli/runInitial.ts` for the actual work.
 */
import { runInitialCli } from './cli/runInitial.js';

const argv = process.argv.slice(2);
if (argv[0] === 'initial') {
	const url = argv[1];
	const max = argv[2] ? Number(argv[2]) : undefined;
	if (!url) {
		console.error('Usage: npm run dev -- initial <url> [max]');
		process.exit(1);
	}
	runInitialCli(url, max).catch((err) => {
		console.error(err);
		process.exit(1);
	});
} else {
	console.log('Meta Ads Scraper CLI');
	console.log('  npm run dev -- initial <url> [max]');
}
