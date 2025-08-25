import { test, expect } from '@playwright/test';

test('has title', async ({ page }) => {
  await page.goto('/');

  // Expect a title "to contain" a substring.
  await expect(page).toHaveTitle(/Subtracker/);
});

test('redirect to dashboard', async ({ page }) => {
  await page.goto('/');

  // Should redirect to dashboard
  await expect(page).toHaveURL('/dashboard');
});

test('404 page', async ({ page }) => {
  await page.goto('/non-existent-page');

  // Should show 404 page
  await expect(page.locator('h1')).toContainText('404');
  await expect(page.locator('h2')).toContainText('Page Not Found');
});
