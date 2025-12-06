/*
 * src/core/scraper/initialSync.ts
 *
 * Purpose: Perform an initial scrape of a Meta Ads Library page URL. This
 * function visits the provided Ads Library URL, captures ad-like JSON/XHR
 * responses using the Puppeteer capture helper, normalizes each ad, groups
 * them by `page_id`, and saves them using the file storage helper.
 *
 * Inputs:
 *  - url: Ads Library URL (required)
 *  - max: optional limit of ads to store per page
 *
 * Output: Promise resolving to a summary { pages, results } describing how many
 * pages were processed and counts saved per page.
 */
import captureAdsFromUrl from '../puppeteer/capture.js';
import { upsertAds } from '../storage/fsStorage.js';
import { normalizeAdId } from '../utils/id.js';
export async function initialSync(url: string, max?: number) {
	if (!url) throw new Error('url is required');
	// capture ads
	const ads = await captureAdsFromUrl(url, max);

	// group by page id heuristically
	const groups: Record<string, any[]> = {};
	for (const ad of ads) {
		const pageId = ad.page_id || ad.pageId || (ad.page && ad.page.id) || new URL(url).searchParams.get('view_all_page_id') || 'unknown';
		const pid = String(pageId);
		groups[pid] = groups[pid] || [];
		// normalize ad id
		const adId = normalizeAdId(ad);
		groups[pid].push({ ad_id: String(adId), page_id: pid, ...ad });
	}

	const results: Record<string, { saved: number }> = {};
	for (const pid of Object.keys(groups)) {
		const slice = max ? groups[pid].slice(0, max) : groups[pid];
		const pageData = await upsertAds(pid, slice);
		results[pid] = { saved: pageData.ads.length };
	}

	return { pages: Object.keys(results).length, results };
}

export default initialSync;
