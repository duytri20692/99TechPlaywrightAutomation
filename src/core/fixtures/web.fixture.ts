import { test as base, Page, BrowserContext } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { CartPage } from '../../pages/CartPage';
import { HomePage } from '../../pages/HomePage';
import { Logger } from '../../utils/logger';
import { FileSystemHelper } from '../../utils/fileSystemHelper';
import { getEnv, hasEnv } from '../../utils/envManager';
import path from 'path';
import fs from 'fs';

type WebFixtures = {
  loginPage: LoginPage;
  cartPage: CartPage;
  homePage: HomePage;
  authenticatedPage: Page;
  authenticatedContext: BrowserContext;
};

// Helper function to check if user should be authenticated
function shouldAuthenticate(testInfo: any): boolean {
  const tags = testInfo.tags || [];
  return tags.some((tag: string) => tag.includes('@authenticated') || tag.includes('@auth'));
}

export const webTest = base.extend<WebFixtures>({
  // Login page fixture
  loginPage: async ({ page }, use) => {
    Logger.info('Initializing LoginPage');
    const loginPage = new LoginPage(page);
    await use(loginPage);
    Logger.info('LoginPage fixture completed');
  },

  // Cart page fixture
  cartPage: async ({ page }, use) => {
    Logger.info('Initializing CartPage');
    const cartPage = new CartPage(page);
    await use(cartPage);
    Logger.info('CartPage fixture completed');
  },

  // Home page fixture
  homePage: async ({ page }, use) => {
    Logger.info('Initializing HomePage');
    const homePage = new HomePage(page);
    await use(homePage);
    Logger.info('HomePage fixture completed');
  },

  // Authenticated context fixture - creates a context with saved auth state
  authenticatedContext: async ({ browser }, use, testInfo) => {
    const storageStatePath = path.join(process.cwd(), 'test-results', '.auth', 'user.json');
    
    let context: BrowserContext;
    
    // Try to use saved authentication state
    if (fs.existsSync(storageStatePath)) {
      Logger.info('Loading saved authentication state');
      context = await browser.newContext({
        storageState: storageStatePath
      });
    } else {
      Logger.info('No saved auth state found, creating new context');
      context = await browser.newContext();
    }

    await use(context);
    
    // Save authentication state after test if it was successful
    if (testInfo.status === 'passed' && shouldAuthenticate(testInfo)) {
      const authDir = path.dirname(storageStatePath);
      FileSystemHelper.ensureDir(authDir);
      await context.storageState({ path: storageStatePath });
      Logger.info('Authentication state saved');
    }
    
    await context.close();
    Logger.info('Authenticated context closed');
  },

  // Authenticated page fixture - page with authentication
  authenticatedPage: async ({ authenticatedContext }, use) => {
    Logger.info('Creating authenticated page');
    const page = await authenticatedContext.newPage();
    
    await use(page);
    
    await page.close();
    Logger.info('Authenticated page closed');
  }
});

// Web test hooks
webTest.beforeEach(async ({ page }, testInfo) => {
  Logger.info(`Starting web test: ${testInfo.title}`);
  Logger.info(`File: ${testInfo.file}`);
  
  // Navigate to base URL if specified
  if (hasEnv('BASE_URL') && !testInfo.tags.includes('@no-navigation')) {
    await page.goto(getEnv('BASE_URL'));
    Logger.info(`Navigated to base URL: ${getEnv('BASE_URL')}`);
  }

  // Set default viewport size for consistency
  await page.setViewportSize({ width: 1280, height: 720 });
});

webTest.afterEach(async ({ page }, testInfo) => {
  // Log console messages if test failed
  if (testInfo.status === 'failed') {
    const logsDir = path.join(process.cwd(), 'reports', 'logs', 'web');
    FileSystemHelper.ensureDir(logsDir);

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const logFile = path.join(
      logsDir,
      `web-failure-${testInfo.title.replace(/[^a-z0-9]/gi, '_')}-${timestamp}.log`
    );

    const logContent = `
Test: ${testInfo.title}
File: ${testInfo.file}
Status: ${testInfo.status}
Duration: ${testInfo.duration}ms
URL: ${page.url()}
Error: ${testInfo.error?.message || 'Unknown error'}
Stack: ${testInfo.error?.stack || 'No stack trace'}
`;

    fs.writeFileSync(logFile, logContent);
    Logger.error(`Web test failed. Logs saved: ${logFile}`);

    // Take screenshot on failure
    const screenshotDir = path.join(process.cwd(), 'reports', 'screenshots', 'web');
    FileSystemHelper.ensureDir(screenshotDir);

    const screenshotPath = path.join(
      screenshotDir,
      `web-failure-${testInfo.title.replace(/[^a-z0-9]/gi, '_')}-${timestamp}.png`
    );

    try {
      await page.screenshot({ path: screenshotPath, fullPage: true });
      Logger.info(`Failure screenshot saved: ${screenshotPath}`);
    } catch (error) {
      Logger.error(`Failed to capture screenshot: ${(error as Error).message}`);
    }
  }

  Logger.info(`Web test completed: ${testInfo.title} - ${testInfo.status} (${testInfo.duration}ms)`);
});

// Helper function to login and save auth state
export async function setupAuthentication(page: Page, username: string, password: string): Promise<void> {
  Logger.info(`Setting up authentication for user: ${username}`);
  
  const loginPage = new LoginPage(page);
  await page.goto(getEnv('BASE_URL', 'https://www.demoblaze.com'));
  
  // Perform login
  await loginPage.login(username, password);
  
  // Wait for successful login
  await page.waitForTimeout(2000);
  
  // Save storage state
  const storageStatePath = path.join(process.cwd(), 'test-results', '.auth', 'user.json');
  const authDir = path.dirname(storageStatePath);
  
  FileSystemHelper.ensureDir(authDir);
  
  await page.context().storageState({ path: storageStatePath });
  Logger.info('Authentication setup complete');
}

