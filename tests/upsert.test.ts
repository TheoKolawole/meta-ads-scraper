import * as storage from '../src/core/storage/fsStorage';

describe('fsStorage upsertAds', () => {
	const pageId = 'upsert-test';

	beforeEach(async () => {
		await storage.removePage(pageId).catch(() => {});
	});
	afterEach(async () => {
		await storage.removePage(pageId).catch(() => {});
	});

	it('inserts and merges ads by ad_id', async () => {
		const initial = [
			{ ad_id: 'a1', page_id: pageId, is_active: true },
			{ ad_id: 'a2', page_id: pageId, is_active: true },
		];
		await storage.upsertAds(pageId, initial);
		let pd = await storage.loadPageData(pageId);
		expect(pd).not.toBeNull();
		expect(pd!.ads.length).toBe(2);

		// upsert with changed is_active for a1 and a new ad a3
		await storage.upsertAds(pageId, [
			{ ad_id: 'a1', page_id: pageId, is_active: false, end_date: '2025-12-01' },
			{ ad_id: 'a3', page_id: pageId, is_active: true },
		]);

		pd = await storage.loadPageData(pageId);
		expect(pd).not.toBeNull();
		expect(pd!.ads.length).toBe(3);
		const a1 = pd!.ads.find((a) => a.ad_id === 'a1');
		expect(a1).toBeTruthy();
		expect(a1!.is_active).toBe(false);
		expect(a1!.end_date).toBe('2025-12-01');
	});
});
