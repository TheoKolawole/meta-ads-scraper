/*
 * src/core/utils/id.ts
 *
 * Purpose: Provide a small utility to normalize and produce a stable ad id
 * for incoming ad objects. Prefer explicit ids found in the payload, and
 * fall back to a deterministic hash of a small subset of fields to avoid
 * using large JSON strings as keys.
 */
import crypto from 'crypto';

/**
 * Generate a stable, short id for an ad object.
 * Prefer existing ids if present, otherwise hash selected fields.
 */
export function normalizeAdId(ad: any): string {
	if (!ad) return '';
	const candidates = [ad.ad_id, ad.id, ad.node && ad.node.id, ad.adId, ad.adID];
	for (const c of candidates) {
		if (c) return String(c);
	}

	// fallback: hash a small, deterministic subset of the ad
	const subset: any = {};
	if (ad.page_id) subset.page_id = ad.page_id;
	if (ad.pageId) subset.page_id = ad.pageId;
	if (ad.end_date) subset.end_date = ad.end_date;
	if (ad.is_active !== undefined) subset.is_active = ad.is_active;
	if (ad.title) subset.title = ad.title;

	const str = JSON.stringify(subset) || JSON.stringify(ad || {});
	return crypto.createHash('sha1').update(str).digest('hex');
}

export default normalizeAdId;
