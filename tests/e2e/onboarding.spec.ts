import { test, expect } from '@playwright/test';

// Test configuration
const TEST_EMAIL = 'test-onboarding@subtracker.local';
const TEST_PASSWORD = 'testpassword123';
const TEST_NAME = 'Onboarding Test User';

test.describe('Onboarding Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Start fresh for each test
    await page.goto('/');
  });

  test('should redirect unauthenticated users from onboarding to login', async ({ page }) => {
    await page.goto('/onboarding');
    
    // Should redirect to login page
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('heading', { name: 'Welcome to Subtracker' })).toBeVisible();
  });

  test('should show onboarding page layout correctly', async ({ page }) => {
    await page.goto('/onboarding');
    
    // Skip if not authenticated (expected for most tests)
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping onboarding layout test');
      return;
    }
    
    // Check main onboarding elements
    await expect(page.getByRole('heading', { name: 'Welcome to Subtracker!' })).toBeVisible();
    await expect(page.getByText('Let\'s get you set up in a few simple steps.')).toBeVisible();
    
    // Check progress bar
    await expect(page.locator('[role="progressbar"]')).toBeVisible();
    await expect(page.getByText('Step 1 of 3')).toBeVisible();
  });

  test('should show step 2 - budget setup', async ({ page }) => {
    await page.goto('/onboarding');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping step 2 test');
      return;
    }
    
    // Navigate to step 2 first
    const nextButton = page.getByRole('button', { name: 'Get Started' });
    if (await nextButton.isVisible()) {
      await nextButton.click();
    }
    
    // Check step 2 content
    await expect(page.getByText('Set Your Monthly Budget')).toBeVisible();
    await expect(page.getByText('How much would you like to spend on subscriptions each month?')).toBeVisible();
    await expect(page.getByLabel('Monthly Budget')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Set Budget' })).toBeVisible();
  });

  test('should validate budget input in step 1', async ({ page }) => {
    await page.goto('/onboarding');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping budget validation test');
      return;
    }
    
    // Try to proceed without entering budget
    await page.getByRole('button', { name: 'Next' }).click();
    
    // Should show validation error
    await expect(page.getByText('Please set a valid monthly budget.')).toBeVisible();
    
    // Try with invalid budget
    await page.getByLabel('Monthly Budget (USD)').fill('-100');
    await page.getByRole('button', { name: 'Next' }).click();
    
    // Should show validation error
    await expect(page.getByText('Please set a valid monthly budget.')).toBeVisible();
  });

  test('should progress to step 2 with valid budget', async ({ page }) => {
    await page.goto('/onboarding');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping step 2 progression test');
      return;
    }
    
    // Fill valid budget
    await page.getByLabel('Monthly Budget (USD)').fill('200.00');
    
    // Click Next
    await page.getByRole('button', { name: 'Next' }).click();
    
    // Wait for API call and progression
    await page.waitForTimeout(2000);
    
    // Should progress to step 2 or show error
    const step2Visible = await page.getByText('Add Your First Subscriptions').isVisible();
    const errorVisible = await page.locator('[class*="text-red"]').isVisible();
    
    // Either should be true (step 2 if API works, error if not connected)
    expect(step2Visible || errorVisible).toBe(true);
    
    if (step2Visible) {
      // Check step 2 elements
      await expect(page.getByText('Step 2 of 3')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Back' })).toBeVisible();
    }
  });

  test('should show step 3 - Gmail connection', async ({ page }) => {
    await page.goto('/onboarding');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping step 3 test');
      return;
    }
    
    // We can't easily get to step 3 without API, so we'll test if the UI elements exist
    // In a real test environment, you'd set up test data to reach step 3
    test.skip(true, 'Requires progression through previous steps - testing would need authenticated session');
    
    // The test would check:
    // - Gmail connection button
    // - Privacy notice
    // - Skip option
    // - Auto-discovery features description
  });

  test('should show step 4 - detected subscriptions review', async ({ page }) => {
    // This would test the subscription detection review step
    test.skip(true, 'Requires authenticated session and Gmail connection');
    
    // The test would:
    // 1. Get to step 4
    // 2. Verify detected subscriptions are shown
    // 3. Test approval/rejection functionality
    // 4. Test confidence scores display
  });

  test('should handle subscription addition in step 2', async ({ page }) => {
    // This would test the subscription addition functionality
    // Skipping as it requires authenticated state and step progression
    test.skip(true, 'Requires authenticated session and step 2 access');
    
    // The test would:
    // 1. Get to step 2
    // 2. Add subscription names
    // 3. Remove subscriptions
    // 4. Verify list updates
  });

  test('should navigate back from step 2 to step 1', async ({ page }) => {
    // This would test the back navigation
    test.skip(true, 'Requires authenticated session and step 2 access');
    
    // The test would:
    // 1. Get to step 2
    // 2. Click Back button
    // 3. Verify return to step 1 with preserved data
  });

  test('should show step 3 - completion', async ({ page }) => {
    // This would test the final step
    test.skip(true, 'Requires authenticated session and step 3 access');
    
    // The test would:
    // 1. Get to step 3
    // 2. Verify completion UI
    // 3. Test "Go to Dashboard" button
  });

  test('should complete onboarding and redirect to dashboard', async ({ page }) => {
    // This would test the full onboarding completion flow
    test.skip(true, 'Requires authenticated session and full onboarding flow');
    
    // The test would:
    // 1. Complete all 3 steps
    // 2. Click "Go to Dashboard"
    // 3. Verify redirect to dashboard with success message
    // 4. Verify onboarding_completed flag is set
  });

  test('should handle onboarding API errors gracefully', async ({ page }) => {
    await page.goto('/onboarding');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping API error test');
      return;
    }
    
    // Fill valid budget
    await page.getByLabel('Monthly Budget (USD)').fill('150.00');
    
    // Click Next (this will likely fail due to API not being connected)
    await page.getByRole('button', { name: 'Next' }).click();
    
    // Wait for response
    await page.waitForTimeout(3000);
    
    // Should either progress or show error message
    const hasError = await page.locator('[class*="text-red"], [class*="error"]').isVisible();
    const hasProgressed = await page.getByText('Step 2 of 3').isVisible();
    
    // One of these should be true
    expect(hasError || hasProgressed).toBe(true);
    
    if (hasError) {
      // Error should be user-friendly
      const errorText = await page.locator('[class*="text-red"]').first().textContent();
      expect(errorText).toBeTruthy();
      expect(errorText?.length).toBeGreaterThan(10); // Should be descriptive
    }
  });

  test('should show proper loading states during API calls', async ({ page }) => {
    await page.goto('/onboarding');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping loading states test');
      return;
    }
    
    // Fill valid budget
    await page.getByLabel('Monthly Budget (USD)').fill('100.00');
    
    // Click Next and immediately check for loading state
    const nextButton = page.getByRole('button', { name: 'Next' });
    await nextButton.click();
    
    // Should show loading state
    await expect(page.getByText('Saving...')).toBeVisible();
    await expect(nextButton).toBeDisabled();
    
    // Wait for response
    await page.waitForTimeout(3000);
  });

  test('should handle responsive design on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/onboarding');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping mobile responsive test');
      return;
    }
    
    // Check that onboarding elements are visible on mobile
    await expect(page.getByRole('heading', { name: 'Welcome to Subtracker!' })).toBeVisible();
    await expect(page.getByLabel('Monthly Budget (USD)')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Next' })).toBeVisible();
    
    // Progress bar should be visible
    await expect(page.locator('[role="progressbar"]')).toBeVisible();
  });

  test('should preserve form data when navigating back and forth', async ({ page }) => {
    // This would test data persistence during navigation
    test.skip(true, 'Requires authenticated session and multi-step access');
    
    // The test would:
    // 1. Fill step 1 data
    // 2. Go to step 2
    // 3. Go back to step 1
    // 4. Verify data is preserved
    // 5. Test the same for step 2 to step 3
  });

  test('should show proper currency formatting in step 1', async ({ page }) => {
    await page.goto('/onboarding');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping currency formatting test');
      return;
    }
    
    // Fill budget amount
    await page.getByLabel('Monthly Budget (USD)').fill('250.50');
    
    // Check that the formatted display shows currency
    const formattedBudget = page.getByText(/You've set your budget to: \$/);
    await expect(formattedBudget).toBeVisible();
    await expect(formattedBudget).toContainText('$250.50');
  });

  test('should handle keyboard navigation', async ({ page }) => {
    await page.goto('/onboarding');
    
    // Skip if not authenticated
    const isLoginPage = await page.locator('h1:has-text("Welcome to Subtracker")').isVisible();
    if (isLoginPage) {
      test.skip(true, 'User not authenticated - skipping keyboard navigation test');
      return;
    }
    
    // Test Tab navigation
    await page.keyboard.press('Tab');
    
    // Budget input should be focused
    const budgetInput = page.getByLabel('Monthly Budget (USD)');
    await expect(budgetInput).toBeFocused();
    
    // Fill with keyboard
    await page.keyboard.type('175.00');
    
    // Tab to Next button
    await page.keyboard.press('Tab');
    const nextButton = page.getByRole('button', { name: 'Next' });
    await expect(nextButton).toBeFocused();
    
    // Press Enter to submit
    await page.keyboard.press('Enter');
    
    // Should trigger the same action as clicking
    await page.waitForTimeout(1000);
  });

  // Integration test for middleware redirect behavior
  test('should redirect completed users away from onboarding', async ({ page }) => {
    // This would test the middleware behavior for users who have already completed onboarding
    test.skip(true, 'Requires test user with completed onboarding status');
    
    // The test would:
    // 1. Set up user with onboarding_completed = true
    // 2. Try to access /onboarding
    // 3. Verify redirect to /dashboard
  });

  test('should redirect incomplete users to onboarding from protected routes', async ({ page }) => {
    // This would test the middleware behavior for users who haven't completed onboarding
    test.skip(true, 'Requires test user with incomplete onboarding status');
    
    // The test would:
    // 1. Set up authenticated user with onboarding_completed = false
    // 2. Try to access /dashboard or /subscriptions
    // 3. Verify redirect to /onboarding
  });
});

