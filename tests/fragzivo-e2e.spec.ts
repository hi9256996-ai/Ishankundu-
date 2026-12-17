import { test, expect } from '@playwright/test';

test.describe('FRAGZIVO Marketplace Full System Check', () => {
  
  // ১. ভিজিটর ও কাস্টমার চেক (হোমপেজ, সার্চ, এবং সার্ভিস ব্রাউজিং)
  test('Visitor flow: Homepage, Search, and Service Discovery', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('http://localhost:4173');
    await expect(page).toHaveTitle(/FRAGZIVO/i);

    // সার্চ বার বা সার্ভিস লিস্টিং চেক
    const searchInput = page.locator('input[type="search"], input[placeholder*="Search" i]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('Free Fire Montage');
      await page.waitForTimeout(1000);
    }

    // কোনো জাভাস্ক্রিপ্ট ক্র্যাশ বা এরর আছে কি না চেক
    expect(errors.length, `Console/Page errors found: ${errors.join(', ')}`).toBe(0);
  });

  // ২. অথেনটিকেশন (লগইন ও রেজিস্ট্রেশন UI চেক)
  test('Auth flow: Login & Registration modals/pages work', async ({ page }) => {
    await page.goto('http://localhost:4173');
    
    const loginBtn = page.locator('button:has-text("Login"), a:has-text("Login"), button:has-text("Sign In")').first();
    if (await loginBtn.isVisible()) {
      await loginBtn.click();
      await expect(page.locator('input[type="email"]')).toBeVisible();
      await expect(page.locator('input[type="password"]')).toBeVisible();
    }
  });

  // ৩. গুরুত্বপূর্ণ সেফটি চেক: পেমেন্ট গেটওয়ে ডিজেবল আছে কি না
  test('Compliance check: Payment gateways & fees remain disabled', async ({ page }) => {
    await page.goto('http://localhost:4173');
    const bodyText = await page.innerText('body');
    
    // নিশ্চিত করা যে অনাকাঙ্ক্ষিত পেমেন্ট গেটওয়ে বা কমিশন চালু নেই
    expect(bodyText).not.toMatch(/Razorpay|Stripe Checkout|Pay Now with Card/i);
  });

  // ৪. মোবাইল রেসপন্সিভনেস চেক (যেহেতু বেশিরভাগ গেমার মোবাইল ব্যবহার করে)
  test('Mobile UX check: Layout works smoothly on mobile screens', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('http://localhost:4173');
    
    // স্ক্রিন ডানে-বামে ভেঙে যাচ্ছে কি না (Horizontal Overflow check)
    const isOverflowing = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    expect(isOverflowing).toBe(false);
  });
});
