/*
 * src/core/puppeteer/capture.ts
 *
 * Purpose: Launch a headless browser (Puppeteer) and capture JSON/XHR responses
 * that look like Meta Ads Library ad objects. This module exposes a simple
 * backwards-compatible function `captureAdsFromUrl(url, max?, timeout?)` and a
 * more flexible `captureAdsFromUrlWithOptions(url, options)`.
 *
 * Inputs:
 *  - url: Ads Library page URL to visit
 *  - max/timeout/options: optional capture limits and timing controls
 * Outputs: Promise<Array<object>> of captured ad-like objects (deduplicated)
 * Error modes: navigation timeouts and Puppeteer launch errors are propagated.
 */
import puppeteer, { Response as PuppeteerResponse } from 'puppeteer';
type AnyObj = Record<string, any>;

export type CaptureOptions = {
	max?: number;
	timeout?: number;
	headless?: boolean;
	waitAfterLoadMs?: number;
};

/**
 * Launch a headless browser and capture JSON responses that look like ad entries.
 * This is a heuristic-based collector: it collects any JSON response that contains
 * objects with keys like 'ad_id', 'ad_creative', 'page_id', or 'ad_snapshot_url'.
 */
export async function captureAdsFromUrl(url: string, max?: number, timeout = 30000): Promise<AnyObj[]> {
	// Backwards-compatible signature: (url, max, timeout)
	return captureAdsFromUrlWithOptions(url, { max, timeout });
}

export async function captureAdsFromUrlWithOptions(url: string, options: CaptureOptions = {}): Promise<AnyObj[]> {
	const { max, timeout = 30000, headless = true, waitAfterLoadMs = 3000 } = options;
	const browser = await puppeteer.launch({ headless });
	const page = await browser.newPage();
	const collected: AnyObj[] = [];

	const pushIfAd = (obj: AnyObj) => {
		if (!obj || typeof obj !== 'object') return;
		const keys = Object.keys(obj);
		if (keys.includes('ad_id') || keys.includes('adCreative') || keys.includes('ad_snapshot_url') || keys.includes('page_id') || keys.includes('pageId')) {
			collected.push(obj);
		} else if (keys.includes('data') && Array.isArray(obj.data)) {
			for (const it of obj.data) pushIfAd(it);
		}
	};

	const onResponse = async (res: PuppeteerResponse) => {
		try {
			const headers = (res as any).headers ? (res as any).headers() : res.headers();
			const ct = (headers && (headers['content-type'] || headers['Content-Type'])) || '';
			if (!ct.includes('application/json')) return;
			const j: unknown = await res.json();
			if (Array.isArray(j)) {
				for (const item of j) pushIfAd(item as AnyObj);
			} else {
				pushIfAd(j as AnyObj);
			}
		} catch (e) {
			// ignore JSON parse errors
		}
	};

	page.on('response', onResponse as any);

	try {
		await Promise.race([page.goto(url, { waitUntil: 'networkidle2' as any }), new Promise((_, rej) => setTimeout(() => rej(new Error('navigation timeout')), timeout))]);

		// allow async XHRs to complete
		await page.waitForTimeout(waitAfterLoadMs);

		// attempt to scroll a few times to trigger lazy loads
		for (let i = 0; i < 4; i++) {
			await page.evaluate(() => window.scrollBy(0, window.innerHeight));
			await page.waitForTimeout(1000);
			if (max && collected.length >= max) break;
		}

		// Deduplicate by ad_id if present, otherwise fallback to JSON string
		const dedup = new Map<string, AnyObj>();
		for (const it of collected) {
			const id = it.ad_id || it.id || (it.node && it.node.id) || JSON.stringify(it);
			const key = String(id);
			if (!dedup.has(key)) dedup.set(key, it);
			if (max && dedup.size >= max) break;
		}

		return Array.from(dedup.values());
	} catch (err) {
		throw new Error(`captureAdsFromUrl failed for ${url}: ${(err && (err as Error).message) || err}`);
	} finally {
		try {
			await page.close();
		} catch (_) {}
		try {
			await browser.close();
		} catch (_) {}
	}
}

// Keep the old default signature compatible: default is the simple wrapper
export default captureAdsFromUrl;
