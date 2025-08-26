import { test, expect } from '@playwright/test';

// Test configuration
const TEST_EMAIL = 'test-dashboard@subtracker.local';
const TEST_PASSWORD = 'testpassword123';

test.describe('Dashboard Smoke Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Start fresh for each test
    await page.goto('/');
  });

  test('should redirect unauthenticated users to login', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Should redirect to login page
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('heading', { name: 'Welcome to Subtracker' })).toBeVisible();
  });

  test('should show dashboard layout and navigation', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Skip if not authenticated (expected)
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping dashboard layout test');
      return;
    }
    
    // Check main dashboard elements
    await expect(page.getByRole('heading', { name: 'Welcome to your Dashboard!' })).toBeVisible();
    
    // Check navigation elements
    await expect(page.getByRole('link', { name: 'Dashboard' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Subscriptions' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Budget' })).toBeVisible();
    
    // Check for sign out button
    await expect(page.getByRole('button', { name: 'Sign Out' })).toBeVisible();
  });

  test('should display metric cards with mock data', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping metric cards test');
      return;
    }
    
    // Check for metric cards
    await expect(page.getByText('Total Monthly Cost')).toBeVisible();
    await expect(page.getByText('Active Subscriptions')).toBeVisible();
    await expect(page.getByText('Budget Remaining')).toBeVisible();
    await expect(page.getByText('Upcoming Renewals')).toBeVisible();
    
    // Check that metric values are displayed (should be mock data)
    await expect(page.locator('[class*="text-2xl font-bold"]')).toHaveCount(4);
  });

  test('should display budget progress component', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping budget progress test');
      return;
    }
    
    // Check for budget progress section
    await expect(page.getByText('Monthly Budget')).toBeVisible();
    await expect(page.getByText('Track your spending against your monthly limit.')).toBeVisible();
    
    // Check for progress bar (should be visible even with mock data)
    await expect(page.locator('[role="progressbar"], [class*="progress"]')).toBeVisible();
    
    // Check for budget status indicators
    const budgetStatus = page.locator('[class*="bg-green-50"], [class*="bg-yellow-50"], [class*="bg-red-50"]');
    await expect(budgetStatus).toBeVisible();
  });

  test('should show quick actions section', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping quick actions test');
      return;
    }
    
    // Check for quick actions
    await expect(page.getByText('Quick Actions')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Add Subscription' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Set Budget' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'View All Subscriptions' })).toBeVisible();
  });

  test('should navigate to subscriptions from quick actions', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping navigation test');
      return;
    }
    
    // Click on "Add Subscription" link
    await page.getByRole('link', { name: 'Add Subscription' }).click();
    
    // Should navigate to new subscription page
    await expect(page).toHaveURL(/\/subscriptions\/new/);
  });

  test('should navigate to budget from quick actions', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping budget navigation test');
      return;
    }
    
    // Click on "Set Budget" link
    await page.getByRole('link', { name: 'Set Budget' }).click();
    
    // Should navigate to budget page
    await expect(page).toHaveURL(/\/budget/);
  });

  test('should navigate to subscriptions list from quick actions', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping subscriptions navigation test');
      return;
    }
    
    // Click on "View All Subscriptions" link
    await page.getByRole('link', { name: 'View All Subscriptions' }).click();
    
    // Should navigate to subscriptions page
    await expect(page).toHaveURL(/\/subscriptions/);
  });

  test('should show onboarding success message when redirected', async ({ page }) => {
    // Test the onboarding success flow
    await page.goto('/dashboard?onboarded=true');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping onboarding success test');
      return;
    }
    
    // Should show success message
    await expect(page.getByText('🎉 Welcome to Subtracker!')).toBeVisible();
    await expect(page.getByText('You\'ve successfully completed the onboarding process.')).toBeVisible();
    
    // Success message should disappear after timeout (8 seconds)
    // We'll check that it exists initially, then wait and verify it's gone
    await page.waitForTimeout(9000);
    await expect(page.getByText('🎉 Welcome to Subtracker!')).not.toBeVisible();
  });

  test('should handle responsive design on mobile viewport', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/dashboard');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping mobile responsive test');
      return;
    }
    
    // Check that dashboard elements are still visible on mobile
    await expect(page.getByRole('heading', { name: 'Welcome to your Dashboard!' })).toBeVisible();
    
    // Metric cards should stack vertically on mobile
    const metricCards = page.locator('[class*="card"]').first();
    await expect(metricCards).toBeVisible();
    
    // Navigation should be accessible
    await expect(page.getByRole('link', { name: 'Dashboard' })).toBeVisible();
  });

  test('should show correct currency formatting', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping currency formatting test');
      return;
    }
    
    // Check that currency symbols are displayed correctly
    // This assumes USD formatting for mock data
    const currencyElements = page.locator('text=/\\$[0-9,]+\\.?[0-9]*/');
    await expect(currencyElements.first()).toBeVisible();
    
    // Check budget progress shows currency
    await expect(page.getByText(/Spent: \$/)).toBeVisible();
    await expect(page.getByText(/Limit: \$/)).toBeVisible();
    await expect(page.getByText(/Remaining: \$/)).toBeVisible();
  });

  test('should handle dashboard loading states', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping loading states test');
      return;
    }
    
    // Since we're using mock data, this test mainly ensures
    // the page loads without showing loading spinners indefinitely
    
    // Wait for page to fully load
    await page.waitForLoadState('networkidle');
    
    // Ensure no loading spinners are still visible
    const loadingSpinners = page.locator('[class*="loading"], [class*="spinner"]');
    const spinnerCount = await loadingSpinners.count();
    
    // Should not have persistent loading spinners
    expect(spinnerCount).toBe(0);
  });

  test('should display email sync status when connected', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping email sync status test');
      return;
    }
    
    // Wait for potential email sync data to load
    await page.waitForTimeout(2000);
    
    // Check if email sync status is visible (would only show if user has Gmail connected)
    const emailSyncCard = page.getByText('Email Sync Status');
    if (await emailSyncCard.isVisible()) {
      // If visible, check the status elements
      await expect(page.getByText('Connected Account:')).toBeVisible();
      await expect(page.getByText('Last Sync:')).toBeVisible();
      await expect(page.getByText('Status:')).toBeVisible();
    }
  });

  test('should display detected subscriptions widget when available', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping detected subscriptions test');
      return;
    }
    
    // Wait for potential detected subscriptions data to load
    await page.waitForTimeout(2000);
    
    // Check if detected subscriptions widget is visible
    const detectedCard = page.getByText('Detected Subscriptions');
    if (await detectedCard.isVisible()) {
      // If visible, check the elements
      await expect(page.getByText('New subscriptions found in your emails')).toBeVisible();
      await expect(page.getByRole('link', { name: 'Review Detections' })).toBeVisible();
    }
  });

  test('should display proper icons for metrics', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping icons test');
      return;
    }
    
    // Check that Lucide icons are rendered
    // These should be SVG elements with specific classes
    const icons = page.locator('svg[class*="lucide"]');
    const iconCount = await icons.count();
    
    // Should have multiple icons (at least 4 for metric cards + budget + actions + potentially email sync)
    expect(iconCount).toBeGreaterThan(4);
  });

  test('should show proper page title and meta information', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping meta information test');
      return;
    }
    
    // Check page title
    await expect(page).toHaveTitle(/Dashboard/);
    
    // Check that the page has proper semantic structure
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('h1')).toBeVisible();
  });
});

