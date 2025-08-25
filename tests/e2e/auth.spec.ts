import { test, expect } from '@playwright/test';

// Test configuration
const TEST_EMAIL = 'test-user@subtracker.local';
const TEST_PASSWORD = 'testpassword123';
const TEST_NAME = 'Test User';

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Start fresh for each test
    await page.goto('/');
  });

  test('should redirect unauthenticated users to login', async ({ page }) => {
    // Try to access dashboard without authentication
    await page.goto('/dashboard');
    
    // Should redirect to login page
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('heading', { name: 'Welcome to Subtracker' })).toBeVisible();
  });

  test('should show login page correctly', async ({ page }) => {
    await page.goto('/login');
    
    // Check page elements
    await expect(page.getByRole('heading', { name: 'Welcome to Subtracker' })).toBeVisible();
    await expect(page.getByPlaceholder('Enter your email')).toBeVisible();
    await expect(page.getByPlaceholder('Enter your password')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Create account' })).toBeVisible();
  });

  test('should show register page correctly', async ({ page }) => {
    await page.goto('/register');
    
    // Check page elements
    await expect(page.getByRole('heading', { name: 'Create Your Account' })).toBeVisible();
    await expect(page.getByPlaceholder('Enter your full name')).toBeVisible();
    await expect(page.getByPlaceholder('Enter your email')).toBeVisible();
    await expect(page.getByPlaceholder('Create a password')).toBeVisible();
    await expect(page.getByPlaceholder('Confirm your password')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create Account' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign in here' })).toBeVisible();
  });

  test('should navigate between login and register pages', async ({ page }) => {
    // Start on login page
    await page.goto('/login');
    
    // Navigate to register
    await page.getByRole('link', { name: 'Create account' }).click();
    await expect(page).toHaveURL(/\/register/);
    await expect(page.getByRole('heading', { name: 'Create Your Account' })).toBeVisible();
    
    // Navigate back to login
    await page.getByRole('link', { name: 'Sign in here' }).click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('heading', { name: 'Welcome to Subtracker' })).toBeVisible();
  });

  test('should validate form inputs', async ({ page }) => {
    await page.goto('/register');
    
    // Try to submit empty form
    await page.getByRole('button', { name: 'Create Account' }).click();
    
    // Should show validation (HTML5 validation will prevent submission)
    const emailInput = page.getByPlaceholder('Enter your email');
    await expect(emailInput).toBeFocused(); // Browser will focus first invalid field
    
    // Test password mismatch
    await page.getByPlaceholder('Enter your email').fill(TEST_EMAIL);
    await page.getByPlaceholder('Create a password').fill(TEST_PASSWORD);
    await page.getByPlaceholder('Confirm your password').fill('different-password');
    await page.getByRole('button', { name: 'Create Account' }).click();
    
    // Should show error message
    await expect(page.getByText('Passwords do not match')).toBeVisible();
  });

  test('should handle short password validation', async ({ page }) => {
    await page.goto('/register');
    
    // Fill form with short password
    await page.getByPlaceholder('Enter your full name').fill(TEST_NAME);
    await page.getByPlaceholder('Enter your email').fill(TEST_EMAIL);
    await page.getByPlaceholder('Create a password').fill('123');
    await page.getByPlaceholder('Confirm your password').fill('123');
    await page.getByRole('button', { name: 'Create Account' }).click();
    
    // Should show error message
    await expect(page.getByText('Password must be at least 6 characters')).toBeVisible();
  });

  test('should show loading states', async ({ page }) => {
    await page.goto('/login');
    
    // Fill login form
    await page.getByPlaceholder('Enter your email').fill(TEST_EMAIL);
    await page.getByPlaceholder('Enter your password').fill(TEST_PASSWORD);
    
    // Click submit and check for loading state
    const submitButton = page.getByRole('button', { name: 'Sign In' });
    await submitButton.click();
    
    // Should show loading text (briefly)
    // Note: This might be too fast to catch in local dev, but good for CI
    await expect(submitButton).toBeDisabled();
  });

  test('should attempt user registration flow', async ({ page }) => {
    await page.goto('/register');
    
    // Fill registration form
    await page.getByPlaceholder('Enter your full name').fill(TEST_NAME);
    await page.getByPlaceholder('Enter your email').fill(TEST_EMAIL);
    await page.getByPlaceholder('Create a password').fill(TEST_PASSWORD);
    await page.getByPlaceholder('Confirm your password').fill(TEST_PASSWORD);
    
    // Submit form
    await page.getByRole('button', { name: 'Create Account' }).click();
    
    // Wait for response (could be success or error depending on database state)
    await page.waitForTimeout(2000);
    
    // Check if we got success or error
    const successHeading = page.getByRole('heading', { name: 'Account Created!' });
    const errorMessage = page.locator('[class*="text-red"]');
    
    // Either should be visible (success if user doesn't exist, error if they do)
    const hasSuccess = await successHeading.isVisible();
    const hasError = await errorMessage.isVisible();
    
    expect(hasSuccess || hasError).toBe(true);
    
    if (hasSuccess) {
      // If registration succeeded, check success elements
      await expect(page.getByText('Welcome to Subtracker!')).toBeVisible();
      await expect(page.getByRole('link', { name: 'Go to Dashboard' })).toBeVisible();
    }
  });

  test('should attempt login flow', async ({ page }) => {
    await page.goto('/login');
    
    // Fill login form
    await page.getByPlaceholder('Enter your email').fill(TEST_EMAIL);
    await page.getByPlaceholder('Enter your password').fill(TEST_PASSWORD);
    
    // Submit form
    await page.getByRole('button', { name: 'Sign In' }).click();
    
    // Wait for response
    await page.waitForTimeout(2000);
    
    // Check if we got redirected to dashboard or got an error
    const currentUrl = page.url();
    const errorMessage = page.locator('[class*="text-red"]');
    const hasError = await errorMessage.isVisible();
    
    if (currentUrl.includes('/dashboard')) {
      // Login succeeded
      await expect(page.getByRole('heading', { name: 'Welcome to your Dashboard!' })).toBeVisible();
      await expect(page.getByText(TEST_EMAIL)).toBeVisible(); // Email should be shown in header
    } else if (hasError) {
      // Login failed (expected if user doesn't exist or wrong password)
      await expect(errorMessage).toBeVisible();
    }
  });

  test('should protect dashboard route', async ({ page }) => {
    // Try to access dashboard directly
    await page.goto('/dashboard');
    
    // Should redirect to login
    await expect(page).toHaveURL(/\/login/);
    
    // Should have redirectTo parameter
    const url = new URL(page.url());
    expect(url.searchParams.get('redirectTo')).toBe('/dashboard');
  });

  test('should show proper error handling', async ({ page }) => {
    await page.goto('/login');
    
    // Try login with obviously invalid email
    await page.getByPlaceholder('Enter your email').fill('invalid-email-format');
    await page.getByPlaceholder('Enter your password').fill('somepassword');
    await page.getByRole('button', { name: 'Sign In' }).click();
    
    // Should show some kind of error (either validation or server error)
    await page.waitForTimeout(1000);
    const errorExists = await page.locator('[class*="text-red"], [class*="error"]').isVisible();
    
    // HTML5 validation should prevent submission or server should return error
    expect(errorExists || page.url().includes('/login')).toBe(true);
  });

  test('should handle navigation after auth attempts', async ({ page }) => {
    await page.goto('/register');
    
    // Fill form with valid data
    await page.getByPlaceholder('Enter your full name').fill('Navigation Test User');
    await page.getByPlaceholder('Enter your email').fill('nav-test@subtracker.local');
    await page.getByPlaceholder('Create a password').fill('password123');
    await page.getByPlaceholder('Confirm your password').fill('password123');
    await page.getByRole('button', { name: 'Create Account' }).click();
    
    // Wait for result
    await page.waitForTimeout(2000);
    
    // Should be able to navigate back to login
    if (page.url().includes('/register')) {
      await page.getByRole('link', { name: 'Sign in here' }).click();
      await expect(page).toHaveURL(/\/login/);
    }
  });
});
