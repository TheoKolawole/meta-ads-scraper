/*
 * src/core/scraper/incrementalSync.ts
 *
 * Purpose: Perform an incremental sync for a single page_id. This function
 * loads existing stored data (to compute diffs if needed), captures recent
 * ads via the capture helper, normalizes and upserts them into storage, and
 * updates the `last_synced` timestamp.
 *
 * Inputs:
 *  - pageId: identifier for the Facebook page to sync (required)
 *
 * Output: Promise resolving to { pageId, previous, now, changes } describing
 * the stored counts before and after the sync.
 */
import captureAdsFromUrl from '../puppeteer/capture.js';
import { loadPageData, upsertAds, setLastSynced } from '../storage/fsStorage.js';
import { normalizeAdId } from '../utils/id.js';
export async function incrementalSync(pageId: string) {
	if (!pageId) throw new Error('pageId is required');

	const existing = await loadPageData(pageId);
	const url = `https://www.facebook.com/ads/library/?view_all_page_id=${encodeURIComponent(pageId)}&search_type=page`;

	// capture recent ads
	const ads = await captureAdsFromUrl(url);

	// normalize and upsert
	const normalized = ads.map((ad: any) => {
		const adId = normalizeAdId(ad);
		return { ad_id: String(adId), page_id: pageId, ...ad };
	});

	const pageData = await upsertAds(pageId, normalized);
	await setLastSynced(pageId, new Date().toISOString());

	// determine changes if we had existing data
	const existingCount = existing ? existing.ads.length : 0;
	const newCount = pageData.ads.length;
	const changes = newCount - existingCount;

	return { pageId, previous: existingCount, now: newCount, changes };
}

export default incrementalSync;
