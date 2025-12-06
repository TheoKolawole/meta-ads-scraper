/*
 * src/core/storage/fsStorage.ts
 *
 * Purpose: Simple file-based storage utilities for the scraper. Stores per-page
 * JSON under <DATA_DIR>/<pageId>/ads.json. Provides helpers to save, load,
 * upsert (merge) ads, and manage last_synced metadata.
 *
 * Configuration:
 *  - By default DATA_DIR is `process.cwd()/data/pages`.
 *  - Override with env var `META_ADS_DATA_DIR` or call `setDataDir()` at runtime
 *    (useful for tests and CI to isolate storage).
 *
 * Main exports: savePageData, loadPageData, upsertAds, setLastSynced, listPages,
 * removePage, setDataDir
 */
import fs from 'fs-extra';
import path from 'path';

// Default data directory (per-page JSON files will live under <DATA_DIR>/<pageId>/ads.json)
let DATA_DIR = process.env.META_ADS_DATA_DIR ? path.resolve(process.env.META_ADS_DATA_DIR) : path.join(process.cwd(), 'data', 'pages');

/**
 * Set the data directory at runtime. Useful for tests and CI to isolate storage.
 * If `dir` is relative it will be resolved against process.cwd().
 */
export function setDataDir(dir: string) {
	DATA_DIR = path.isAbsolute(dir) ? dir : path.resolve(process.cwd(), dir);
}

export type AdRecord = {
	ad_id: string;
	page_id?: string;
	is_active?: boolean;
	end_date?: string | null;
	[key: string]: any;
};

export type PageData = {
	page_id: string;
	ads: AdRecord[];
	last_synced?: string | null;
};

async function ensurePageDir(pageId: string) {
	const dir = path.join(DATA_DIR, String(pageId));
	await fs.ensureDir(dir);
	return dir;
}

export async function savePageData(pageId: string, data: PageData) {
	const dir = await ensurePageDir(pageId);
	const file = path.join(dir, 'ads.json');
	await fs.writeJson(file, data, { spaces: 2 });
}

export async function loadPageData(pageId: string): Promise<PageData | null> {
	const dir = path.join(DATA_DIR, String(pageId));
	const file = path.join(dir, 'ads.json');
	try {
		const data = await fs.readJson(file);
		return data as PageData;
	} catch (err) {
		return null;
	}
}

export async function upsertAds(pageId: string, ads: AdRecord[]) {
	const current = (await loadPageData(pageId)) || { page_id: pageId, ads: [], last_synced: null };

	const map = new Map(current.ads.map((a) => [a.ad_id, a]));
	for (const ad of ads) {
		map.set(ad.ad_id, { ...(map.get(ad.ad_id) || {}), ...ad });
	}

	const merged = Array.from(map.values());
	const pageData: PageData = { page_id: pageId, ads: merged, last_synced: new Date().toISOString() };
	await savePageData(pageId, pageData);
	return pageData;
}

export async function setLastSynced(pageId: string, when?: string) {
	const data = (await loadPageData(pageId)) || { page_id: pageId, ads: [], last_synced: null };
	data.last_synced = when ?? new Date().toISOString();
	await savePageData(pageId, data);
}

export async function listPages() {
	await fs.ensureDir(DATA_DIR);
	const entries = await fs.readdir(DATA_DIR);
	return entries;
}

export async function removePage(pageId: string) {
	const dir = path.join(DATA_DIR, String(pageId));
	await fs.remove(dir);
}
