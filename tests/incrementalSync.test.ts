import { incrementalSync } from '../src/core/scraper/incrementalSync';
import * as storage from '../src/core/storage/fsStorage';

jest.mock('../src/core/puppeteer/capture', () => ({
	__esModule: true,
	default: async (url: string) => {
		const pageId = new URL(url).searchParams.get('view_all_page_id') || '777';
		// For incremental test, return one ad only
		return [{ ad_id: `ad-${pageId}-X`, page_id: pageId, is_active: true }];
	},
}));

describe('incrementalSync', () => {
	const pageId = '777';

	beforeEach(async () => {
		await storage.removePage(pageId).catch(() => {});
	});
	afterEach(async () => {
		await storage.removePage(pageId).catch(() => {});
	});

	it('creates or updates page ads and updates last_synced', async () => {
		const res1 = await incrementalSync(pageId);
		expect(res1.pageId).toBe(pageId);
		const pd = await storage.loadPageData(pageId);
		expect(pd).not.toBeNull();
		expect(pd!.ads.length).toBeGreaterThanOrEqual(1);
		expect(pd!.last_synced).toBeTruthy();
	});
});
