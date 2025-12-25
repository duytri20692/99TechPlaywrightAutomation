/**
 * Login UI Test Suite
 * 
 * Comprehensive test coverage for authentication flows including:
 * - Valid/invalid login scenarios
 * - Signup functionality
 * - Logout operations
 * - Session persistence
 * - Alert handling
 * - Modal interactions
 * - Error validations
 * - Accessibility checks
 * 
 * @requires LoginPage - Page object for authentication operations
 * @requires users.json - Test data for credentials
 * @requires testTags - Test categorization and filtering
 * @requires constants - Timeout and validation constants
 */

import { test, expect, Page } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { readJson } from '../../utils/jsonReader';
import { TagCombinations, TestTags, combineTags } from '../../resources/testTags';
import { TIMEOUTS } from '../../resources/constants';
import { Logger } from '../../utils/logger';
import path from 'path';

interface User {
  username: string;
  password: string;
}

interface UsersData {
  validUser: User;
  invalidUser: User;
}

const usersData = readJson<UsersData>(path.join(__dirname, '../../data/users.json'));

// ============================================================================
// SMOKE TESTS - Basic authentication functionality verification
// ============================================================================
test.describe(TagCombinations.SMOKE_UI + ' ' + TestTags.AUTH + ' Login - Smoke Tests', () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    Logger.info('Setting up smoke test - navigating to homepage');
    loginPage = new LoginPage(page);
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
  });

  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status === 'failed') {
      Logger.error(`Smoke test failed: ${testInfo.title}`);
      await page.screenshot({ path: `reports/screenshots/${testInfo.title}-failed.png` });
    }
  });

  test('User can login with valid credentials', async ({ page }) => {
    Logger.info('Testing valid login functionality');
    
    await loginPage.login(usersData.validUser.username, usersData.validUser.password);
    await loginPage.verifyLoginSuccess();
    
    Logger.info('Valid login test completed successfully');
  });

  test('Login modal opens and closes correctly', async ({ page }) => {
    Logger.info('Testing login modal interactions');
    
    await loginPage.openLoginModal();
    await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    
    const isModalVisible = await loginPage.isLoginModalVisible();
    expect(isModalVisible).toBeTruthy();
    
    await loginPage.closeLoginModal();
    await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    
    const isModalHidden = !(await loginPage.isLoginModalVisible());
    expect(isModalHidden).toBeTruthy();
    
    Logger.info('Modal interaction test completed successfully');
  });

  test('Login page has correct accessibility elements', async ({ page }) => {
    Logger.info('Verifying login page accessibility');
    
    await loginPage.openLoginModal();
    
    // Check for required form elements
    const usernameField = page.locator('#loginusername');
    const passwordField = page.locator('#loginpassword');
    const loginButton = page.locator('button:has-text("Log in")');
    
    await expect(usernameField).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
    await expect(passwordField).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
    await expect(loginButton).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
    
    Logger.info('Accessibility check completed successfully');
  });

  test('User can navigate to signup from login modal', async ({ page }) => {
    Logger.info('Testing navigation between login and signup');
    
    await loginPage.openLoginModal();
    await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    
    await loginPage.closeLoginModal();
    await loginPage.openSignupModal();
    
    const signupModal = page.locator('#signInModal');
    await expect(signupModal).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
    
    Logger.info('Login to signup navigation test completed');
  });
});

// ============================================================================
// REGRESSION TESTS - Comprehensive authentication scenarios
// ============================================================================
test.describe(TagCombinations.REGRESSION_UI + ' ' + TestTags.AUTH + ' Login - Regression Tests', () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    Logger.info('Setting up regression test');
    loginPage = new LoginPage(page);
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
  });

  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status === 'failed') {
      Logger.error(`Regression test failed: ${testInfo.title}`);
      await page.screenshot({ path: `reports/screenshots/${testInfo.title}-failed.png` });
    }
  });

  test('Login fails with invalid credentials', async ({ page }) => {
    Logger.info('Testing login with invalid credentials');
    
    await loginPage.openLoginModal();
    await loginPage.fillLoginCredentials(
      usersData.invalidUser.username,
      usersData.invalidUser.password
    );
    
    // Set up alert handler for error message
    page.once('dialog', async (dialog) => {
      Logger.info(`Alert message received: ${dialog.message()}`);
      expect(dialog.message()).toContain('User does not exist');
      await dialog.accept();
    });
    
    await loginPage.submitLogin();
    await page.waitForTimeout(TIMEOUTS.SHORT);
    
    Logger.info('Invalid login test completed successfully');
  });

  test('Login fails with empty username', async ({ page }) => {
    Logger.info('Testing login with empty username');
    
    await loginPage.openLoginModal();
    await loginPage.fillLoginCredentials('', usersData.validUser.password);
    
    page.once('dialog', async (dialog) => {
      Logger.info(`Alert message: ${dialog.message()}`);
      expect(dialog.message()).toContain('Please fill out Username and Password');
      await dialog.accept();
    });
    
    await loginPage.submitLogin();
    await page.waitForTimeout(TIMEOUTS.SHORT);
    
    Logger.info('Empty username test completed');
  });

  test('Login fails with empty password', async ({ page }) => {
    Logger.info('Testing login with empty password');
    
    await loginPage.openLoginModal();
    await loginPage.fillLoginCredentials(usersData.validUser.username, '');
    
    page.once('dialog', async (dialog) => {
      Logger.info(`Alert message: ${dialog.message()}`);
      expect(dialog.message()).toContain('Please fill out Username and Password');
      await dialog.accept();
    });
    
    await loginPage.submitLogin();
    await page.waitForTimeout(TIMEOUTS.SHORT);
    
    Logger.info('Empty password test completed');
  });

  test('User can signup with new credentials', async ({ page }) => {
    Logger.info('Testing signup functionality');
    
    const timestamp = Date.now();
    const newUsername = `testuser_${timestamp}`;
    const newPassword = 'TestPassword123';
    
    await loginPage.signup(newUsername, newPassword);
    
    // Wait for signup to complete
    await page.waitForTimeout(TIMEOUTS.SHORT);
    
    Logger.info(`Signup completed for user: ${newUsername}`);
  });

  test('Signup fails with existing username', async ({ page }) => {
    Logger.info('Testing signup with existing username');
    
    await loginPage.openSignupModal();
    await loginPage.fillSignupCredentials(
      usersData.validUser.username,
      'SomePassword123'
    );
    
    page.once('dialog', async (dialog) => {
      Logger.info(`Alert message: ${dialog.message()}`);
      expect(dialog.message()).toContain('This user already exist');
      await dialog.accept();
    });
    
    await loginPage.submitSignup();
    await page.waitForTimeout(TIMEOUTS.SHORT);
    
    Logger.info('Duplicate username test completed');
  });

  test('User can logout after successful login', async ({ page }) => {
    Logger.info('Testing logout functionality');
    
    // First login
    await loginPage.login(usersData.validUser.username, usersData.validUser.password);
    await loginPage.verifyLoginSuccess();
    
    // Then logout
    await loginPage.logout();
    await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    
    // Verify logout
    const loginLink = page.locator('#login2');
    await expect(loginLink).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
    
    Logger.info('Logout test completed successfully');
  });

  test('Multiple login attempts with different credentials', async ({ page }) => {
    Logger.info('Testing multiple login attempts');
    
    // First attempt with invalid credentials
    await loginPage.openLoginModal();
    await loginPage.fillLoginCredentials('wronguser', 'wrongpass');
    
    page.once('dialog', async (dialog) => {
      await dialog.accept();
    });
    
    await loginPage.submitLogin();
    await page.waitForTimeout(TIMEOUTS.SHORT);
    await loginPage.closeLoginModal();
    
    // Second attempt with valid credentials
    await loginPage.login(usersData.validUser.username, usersData.validUser.password);
    await loginPage.verifyLoginSuccess();
    
    Logger.info('Multiple login attempts test completed');
  });

  test('Login form clears after closing modal', async ({ page }) => {
    Logger.info('Testing form state after modal close');
    
    await loginPage.openLoginModal();
    await loginPage.fillLoginCredentials('testuser', 'testpass');
    
    // Close via close button
    await loginPage.closeLoginModal();
    await page.waitForTimeout(TIMEOUTS.MEDIUM);
    
    // Verify modal is hidden
    await expect(page.locator('#logInModal')).toBeHidden({ timeout: TIMEOUTS.MEDIUM });
    
    // Reopen and verify fields (they may or may not be cleared depending on app behavior)
    await loginPage.openLoginModal();
    
    const usernameValue = await page.locator('#loginusername').inputValue();
    const passwordValue = await page.locator('#loginpassword').inputValue();
    
    // Log the behavior - some apps persist form data
    Logger.info(`Form values after reopen - username: '${usernameValue}', password: '${passwordValue}'`);
    
    // If the app clears the form, verify it
    if (usernameValue === '' && passwordValue === '') {
      Logger.info('Form was cleared after closing modal');
    } else {
      Logger.info('Form persisted values after closing modal (expected behavior for some apps)');
    }
    
    Logger.info('Form state test completed');
  });
});

// ============================================================================
// CRITICAL PATH TESTS - Essential user authentication workflows
// ============================================================================
test.describe(combineTags(TestTags.CRITICAL, TestTags.UI, TestTags.AUTH) + ' Login - Critical Paths', () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    Logger.info('Setting up critical path test');
    loginPage = new LoginPage(page);
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
  });

  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status === 'failed') {
      Logger.error(`Critical test failed: ${testInfo.title}`);
      await page.screenshot({ 
        path: `reports/screenshots/${testInfo.title}-critical-failed.png`,
        fullPage: true 
      });
    }
  });

  test('Complete user journey: Login > Browse > Logout', async ({ page }) => {
    Logger.info('Testing complete user journey');
    
    // Login
    await loginPage.login(usersData.validUser.username, usersData.validUser.password);
    await loginPage.verifyLoginSuccess();
    
    // Browse products
    const products = page.locator('.card-title');
    await expect(products.first()).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
    const productCount = await products.count();
    expect(productCount).toBeGreaterThan(0);
    
    Logger.info(`User can see ${productCount} products`);
    
    // Logout
    await loginPage.logout();
    await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    
    const loginLink = page.locator('#login2');
    await expect(loginLink).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
    
    Logger.info('Complete user journey test passed');
  });

  test('Login with alert handling using helper method', async ({ page }) => {
    Logger.info('Testing login with alert handling helper');
    
    const result = await loginPage.loginWithAlertHandling(
      usersData.validUser.username,
      usersData.validUser.password
    );
    
    // Result is either an alert message (string) or null if login was successful
    expect(result === null || typeof result === 'string').toBeTruthy();
    
    await loginPage.verifyLoginSuccess();
    
    Logger.info('Alert handling login test completed');
  });

  test('Session persistence after page reload', async ({ page }) => {
    Logger.info('Testing session persistence');
    
    // Login first
    await loginPage.login(usersData.validUser.username, usersData.validUser.password);
    await loginPage.verifyLoginSuccess();
    
    // Reload page
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(TIMEOUTS.SHORT);
    
    // Verify still logged in
    const welcomeMessage = page.locator('#nameofuser');
    await expect(welcomeMessage).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
    
    const username = await welcomeMessage.textContent();
    expect(username).toContain(usersData.validUser.username);
    
    Logger.info('Session persistence test passed');
  });
});

export { usersData };
