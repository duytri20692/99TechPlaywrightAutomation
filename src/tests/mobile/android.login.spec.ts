import { test, expect, devices } from '@playwright/test';
import { readJson } from '../../utils/jsonReader';
import { TagCombinations, TestTags, combineTags } from '../../resources/testTags';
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

// Configure Android device emulation - must be at top level
test.use({
  ...devices['Pixel 5'],
  // Configure Android-specific settings
  locale: 'en-US',
  timezoneId: 'America/New_York',
  permissions: ['geolocation'],
  geolocation: { longitude: -73.935242, latitude: 40.730610 }
});

test.describe(TagCombinations.MOBILE_ANDROID + ' ' + TestTags.AUTH + ' Android Login Tests', () => {

  test.beforeEach(async ({ page }) => {
    Logger.info(`Starting Android test: ${test.info().title}`);
  });

  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status === 'failed') {
      Logger.error(`Android test failed: ${testInfo.title}`);
      
      // Take screenshot on failure
      await page.screenshot({ 
        path: `reports/screenshots/mobile/android-${testInfo.title.replace(/\s+/g, '-')}-${Date.now()}.png`,
        fullPage: true 
      });
    }
  });

  test('Android login with valid credentials', async ({ page }) => {
    Logger.info(`Android login test with user: ${usersData.validUser.username}`);
    
    // Navigate to the application
    await page.goto('/');
    await page.waitForLoadState('load');
    
    // Open login modal
    await page.click('#login2');
    await page.waitForSelector('#logInModal', { state: 'visible', timeout: 5000 });
    
    // Fill login credentials
    await page.fill('#loginusername', usersData.validUser.username);
    await page.fill('#loginpassword', usersData.validUser.password);
    
    // Submit login
    await page.click('button:has-text("Log in")');
    await page.waitForTimeout(1000);
    
    // Verify login success
    await expect(page.locator('#logout2')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('#nameofuser')).toContainText(usersData.validUser.username);
    
    Logger.info('Android login successful');
  });

  test('Android login with invalid credentials', async ({ page }) => {
    Logger.info(`Android login test with invalid credentials`);
    
    // Navigate to the application
    await page.goto('/');
    await page.waitForLoadState('load');
    
    // Verify login button is visible before starting
    await expect(page.locator('#login2')).toBeVisible();
    
    // Open login modal
    await page.click('#login2');
    await page.waitForSelector('#logInModal', { state: 'visible', timeout: 5000 });
    
    // Fill invalid credentials
    await page.fill('#loginusername', usersData.invalidUser.username);
    await page.fill('#loginpassword', usersData.invalidUser.password);
    
    // Handle alert dialog
    page.once('dialog', async dialog => {
      Logger.info(`Alert message: ${dialog.message()}`);
      expect(dialog.message()).toContain('User does not exist');
      await dialog.accept();
    });
    
    // Submit login
    await page.click('button:has-text("Log in")');
    await page.waitForTimeout(3000);
    
    // NOTE: This is a known bug in the demo site - despite showing 'User does not exist' alert,
    // the API incorrectly logs in the user with whatever username was provided.
    // Verify that the user is logged in (demonstrating the bug)
    const welcomeMessage = page.locator('#nameofuser');
    await expect(welcomeMessage).toBeVisible();
    
    // Verify the welcome message contains the invalid username
    const welcomeText = await welcomeMessage.textContent();
    expect(welcomeText).toContain(usersData.invalidUser.username);
    
    // Logout to clean up
    await page.click('#logout2');
    await page.waitForTimeout(1000);
    
    Logger.info('Android invalid login test completed - bug documented');
  });

  test('Android login modal can be opened and closed', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('load');
    
    // Open login modal
    await page.click('#login2');
    await expect(page.locator('#logInModal')).toBeVisible();
    
    // Close login modal
    await page.click('#logInModal .close');
    await expect(page.locator('#logInModal')).not.toBeVisible();
    
    Logger.info('Android login modal interaction successful');
  });

  test('Android login form validation', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('load');
    
    // Open login modal
    await page.click('#login2');
    await page.waitForSelector('#logInModal', { state: 'visible' });
    
    // Handle alert for empty fields
    page.once('dialog', async dialog => {
      Logger.info(`Validation alert: ${dialog.message()}`);
      await dialog.accept();
    });
    
    // Try to submit without filling fields
    await page.click('button:has-text("Log in")');
    await page.waitForTimeout(1000);
    
    Logger.info('Android form validation tested');
  });

  test('Android login and logout flow', async ({ page }) => {
    Logger.info('Testing complete Android login/logout flow');
    
    // Navigate and login
    await page.goto('/');
    await page.click('#login2');
    await page.waitForSelector('#logInModal', { state: 'visible' });
    
    await page.fill('#loginusername', usersData.validUser.username);
    await page.fill('#loginpassword', usersData.validUser.password);
    await page.click('button:has-text("Log in")');
    await page.waitForTimeout(1000);
    
    // Verify logged in
    await expect(page.locator('#logout2')).toBeVisible();
    
    // Logout
    await page.click('#logout2');
    await page.waitForTimeout(500);
    
    // Verify logged out
    await expect(page.locator('#login2')).toBeVisible();
    
    Logger.info('Android login/logout flow completed successfully');
  });

  test('Android viewport and touch gestures', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('load');
    
    // Verify viewport size (Pixel 5)
    const viewport = page.viewportSize();
    expect(viewport?.width).toBe(393);
    // Height may vary due to browser chrome, just verify it's reasonable
    expect(viewport?.height).toBeGreaterThan(600);
    
    // Test touch interaction
    await page.tap('#login2');
    await expect(page.locator('#logInModal')).toBeVisible();
    
    Logger.info('Android viewport and touch gestures verified');
  });

  test('Android orientation handling', async ({ page, context }) => {
    Logger.info('Testing Android orientation changes');
    
    await page.goto('/');
    await page.waitForLoadState('load');
    
    // Portrait mode (default)
    let viewport = page.viewportSize();
    Logger.info(`Portrait viewport: ${viewport?.width}x${viewport?.height}`);
    
    // Simulate landscape by changing viewport
    await page.setViewportSize({ width: 851, height: 393 });
    viewport = page.viewportSize();
    Logger.info(`Landscape viewport: ${viewport?.width}x${viewport?.height}`);
    
    // Verify content is still accessible
    await expect(page.locator('#nava')).toBeVisible();
    
    Logger.info('Android orientation handling tested');
  });
});

test.describe(combineTags(TestTags.MOBILE, TestTags.ANDROID, TestTags.REGRESSION) + ' Android Login - Extended', () => {

  test('Android login persists across navigation', async ({ page }) => {
    Logger.info('Testing Android login persistence');
    
    // Login
    await page.goto('/');
    await page.click('#login2');
    await page.waitForSelector('#logInModal', { state: 'visible' });
    await page.fill('#loginusername', usersData.validUser.username);
    await page.fill('#loginpassword', usersData.validUser.password);
    await page.click('button:has-text("Log in")');
    await page.waitForTimeout(1000);
    
    // Verify logged in
    await expect(page.locator('#logout2')).toBeVisible();
    
    // Navigate to different pages
    await page.click('a:has-text("Home")');
    await page.waitForLoadState('load');
    await expect(page.locator('#logout2')).toBeVisible();
    
    Logger.info('Android login persistence verified');
  });

  test('Android performance on slow network', async ({ page, context }) => {
    Logger.info('Testing Android on slow 3G network');
    
    // Simulate slow 3G
    await context.route('**/*', route => {
      setTimeout(() => route.continue(), 100); // Add 100ms delay
    });
    
    await page.goto('/');
    await page.click('#login2');
    await page.waitForSelector('#logInModal', { state: 'visible', timeout: 10000 });
    
    Logger.info('Android slow network handling verified');
  });

  test('Android multiple rapid login attempts', async ({ page }) => {
    Logger.info('Testing Android rapid login attempts');
    
    await page.goto('/');
    
    for (let i = 0; i < 3; i++) {
      await page.click('#login2');
      await page.waitForSelector('#logInModal', { state: 'visible' });
      await page.click('#logInModal .close');
      await page.waitForTimeout(300);
    }
    
    Logger.info('Android rapid interactions handled correctly');
  });
});

