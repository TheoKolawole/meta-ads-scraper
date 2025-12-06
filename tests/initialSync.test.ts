import { initialSync } from '../src/core/scraper/initialSync';
import * as storage from '../src/core/storage/fsStorage';

jest.mock('../src/core/puppeteer/capture', () => ({
	__esModule: true,
	default: async (url: string, max?: number) => {
		// return two fake ads for the page id parsed from URL
		const pageId = new URL(url).searchParams.get('view_all_page_id') || '12345';
		const ads = [
			{ ad_id: `ad-${pageId}-1`, page_id: pageId, is_active: true, end_date: null },
			{ ad_id: `ad-${pageId}-2`, page_id: pageId, is_active: false, end_date: '2025-01-01' },
		];
		return max ? ads.slice(0, max) : ads;
	},
}));

describe('initialSync', () => {
	const pageId = '555';
	const url = `https://www.facebook.com/ads/library/?view_all_page_id=${pageId}`;

	beforeEach(async () => {
		await storage.removePage(pageId).catch(() => {});
	});
	afterEach(async () => {
		await storage.removePage(pageId).catch(() => {});
	});

	it('saves ads and returns page count', async () => {
		const res = await initialSync(url);
		expect(res.pages).toBe(1);
		const pd = await storage.loadPageData(pageId);
		expect(pd).not.toBeNull();
		expect(pd!.ads.length).toBe(2);
		const fields = pd!.ads[0];
		expect(fields).toHaveProperty('ad_id');
		expect(fields).toHaveProperty('page_id');
	});

	it('respects max limit', async () => {
		const res = await initialSync(url, 1);
		expect(res.pages).toBe(1);
		const pd = await storage.loadPageData(pageId);
		expect(pd).not.toBeNull();
		expect(pd!.ads.length).toBe(1);
	});

	it('deduplicates duplicate ads by id', async () => {
		// mock capture to return duplicates for this url
		const dupUrl = `https://www.facebook.com/ads/library/?view_all_page_id=dup`;
		const mockCapture = require('../src/core/puppeteer/capture');
		jest.spyOn(mockCapture, 'default').mockImplementationOnce(async (u: any) => {
			return [
				{ ad_id: 'dup-1', page_id: 'dup', is_active: true },
				{ ad_id: 'dup-1', page_id: 'dup', is_active: false },
			];
		});

		const res = await initialSync(dupUrl);
		expect(res.pages).toBe(1);
		const pd = await storage.loadPageData('dup');
		expect(pd).not.toBeNull();
		// should dedupe to 1 record
		expect(pd!.ads.length).toBe(1);
	});
});
