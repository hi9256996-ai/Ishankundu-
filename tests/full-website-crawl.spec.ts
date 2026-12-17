import { test, expect } from '@playwright/test';

test.describe('FRAGZIVO Full Website Deep Crawl & Interactive Test', () => {
  
  test('Browse and test ALL website pages, buttons, and forms', async ({ page }) => {
    const errors: string[] = [];
    
    // ওয়েবসাইট চালানোর সময় যেকোনো এরর বা ক্র্যাশ ধরার জন্য
    page.on('pageerror', (err) => errors.push(`Website Error: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !msg.text().includes('Firebase')) {
        errors.push(`Console Error: ${msg.text()}`);
      }
    });

    const baseUrl = 'http://localhost:4173';
    const visitedUrls = new Set<string>();
    const urlsToVisit: string[] = [baseUrl];

    // ১. ওয়েবসাইটের সব পেজ অটোমেটিক খুঁজে বের করে ভিজিট করা
    while (urlsToVisit.length > 0 && visitedUrls.size < 25) {
      const currentUrl = urlsToVisit.shift()!;
      if (visitedUrls.has(currentUrl)) continue;
      visitedUrls.add(currentUrl);

      await page.goto(currentUrl, { waitUntil: 'networkidle' });
      await page.waitForTimeout(800);

      // নিশ্চিত করা যে কোনো পেজ সাদা (Blank) হয়ে আটকে নেই
      const bodyText = await page.innerText('body');
      expect(bodyText.trim().length, `Blank page at ${currentUrl}`).toBeGreaterThan(10);

      // ওয়েবসাইটের ভেতরের সব লিংক সংগ্রহ করা
      const links = await page.locator('a[href]').evaluateAll((anchors) =>
        anchors.map((a) => (a as HTMLAnchorElement).href)
      );

      for (const link of links) {
        if (link.startsWith(baseUrl) && !visitedUrls.has(link) && !link.includes('#')) {
          urlsToVisit.push(link);
        }
      }

      // ২. ওয়েবসাইটের সার্চ বার ও ইনপুট বক্স টেস্ট করা
      const inputs = page.locator('input[type="text"], input[type="search"]');
      const inputCount = await inputs.count();
      for (let i = 0; i < Math.min(inputCount, 3); i++) {
        if (await inputs.nth(i).isVisible()) {
          await inputs.nth(i).fill('Free Fire Thumbnail');
          await page.waitForTimeout(400);
        }
      }

      // ৩. ওয়েবসাইটের বাটন, ট্যাব ও ফিল্টার ক্লিক করে চেক করা
      const buttons = page.locator('button:visible');
      const btnCount = await buttons.count();
      for (let i = 0; i < Math.min(btnCount, 8); i++) {
        const btn = buttons.nth(i);
        const text = (await btn.innerText()).toLowerCase();
        if (!text.includes('delete') && !text.includes('logout') && !text.includes('remove')) {
          try {
            await btn.click({ timeout: 1000 });
            await page.waitForTimeout(400);
          } catch {
            // পরের বাটনে যাবে
          }
        }
      }
    }

    console.log(`✅ Total Website Pages Tested: ${visitedUrls.size}`);
    expect(errors.length, `Errors found on website: ${errors.join(' | ')}`).toBe(0);
  });
});
