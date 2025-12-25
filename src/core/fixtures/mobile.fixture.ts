import { test as base, devices, BrowserContext, Page } from '@playwright/test';
import { Logger } from '../../utils/logger';
import { getBrowserConfig } from '../../utils/configLoader';
import { FileSystemHelper } from '../../utils/fileSystemHelper';
import path from 'path';
import fs from 'fs';

// Load browser config for mobile device settings
const browserConfig = getBrowserConfig();

type MobileFixtures = {
  androidContext: BrowserContext;
  iosContext: BrowserContext;
  androidPage: Page;
  iosPage: Page;
  mobileContext: BrowserContext;
  mobilePage: Page;
};

interface MobileDeviceConfig {
  device: string;
  browser: string;
}

// Helper function to get device configuration
function getDeviceConfig(platform: 'android' | 'ios'): any {
  const deviceName = browserConfig.mobileWeb?.[platform]?.device || 
    (platform === 'android' ? 'Pixel 5' : 'iPhone 14');
  
  const device = devices[deviceName];
  
  if (!device) {
    Logger.error(`Device not found: ${deviceName}, falling back to default`);
    return platform === 'android' ? devices['Pixel 5'] : devices['iPhone 14'];
  }
  
  return device;
}

export const mobileTest = base.extend<MobileFixtures>({
  // Android context fixture
  androidContext: async ({ browser }, use) => {
    const deviceConfig = getDeviceConfig('android');
    Logger.info(`Creating Android context with device: ${deviceConfig.name || 'Pixel 5'}`);
    
    const context = await browser.newContext({
      ...deviceConfig,
      permissions: ['geolocation', 'notifications'],
      geolocation: { latitude: 37.7749, longitude: -122.4194 }, // San Francisco
      locale: 'en-US',
      timezoneId: 'America/Los_Angeles'
    });

    await use(context);
    await context.close();
    Logger.info('Android context closed');
  },

  // iOS context fixture
  iosContext: async ({ browser }, use) => {
    const deviceConfig = getDeviceConfig('ios');
    Logger.info(`Creating iOS context with device: ${deviceConfig.name || 'iPhone 14'}`);
    
    const context = await browser.newContext({
      ...deviceConfig,
      permissions: ['geolocation', 'notifications'],
      geolocation: { latitude: 37.7749, longitude: -122.4194 }, // San Francisco
      locale: 'en-US',
      timezoneId: 'America/Los_Angeles'
    });

    await use(context);
    await context.close();
    Logger.info('iOS context closed');
  },

  // Generic mobile context (uses Android by default)
  mobileContext: async ({ browser }, use) => {
    const deviceConfig = getDeviceConfig('android');
    Logger.info(`Creating mobile context with device: ${deviceConfig.name || 'Pixel 5'}`);
    
    const context = await browser.newContext({
      ...deviceConfig,
      permissions: ['geolocation'],
      locale: 'en-US'
    });

    await use(context);
    await context.close();
    Logger.info('Mobile context closed');
  },

  // Android page fixture
  androidPage: async ({ androidContext }, use) => {
    const page = await androidContext.newPage();
    Logger.info('Android page created');
    
    await use(page);
    await page.close();
    Logger.info('Android page closed');
  },

  // iOS page fixture
  iosPage: async ({ iosContext }, use) => {
    const page = await iosContext.newPage();
    Logger.info('iOS page created');
    
    await use(page);
    await page.close();
    Logger.info('iOS page closed');
  },

  // Generic mobile page
  mobilePage: async ({ mobileContext }, use) => {
    const page = await mobileContext.newPage();
    Logger.info('Mobile page created');
    
    await use(page);
    await page.close();
    Logger.info('Mobile page closed');
  }
});

// Mobile test hooks
mobileTest.beforeEach(async ({}, testInfo) => {
  Logger.info(`Starting mobile test: ${testInfo.title}`);
  Logger.info(`Tags: ${testInfo.tags.join(', ')}`);
});

mobileTest.afterEach(async ({ androidContext, iosContext, mobileContext }, testInfo) => {
  if (testInfo.status === 'failed') {
    const screenshotDir = path.join(process.cwd(), 'reports', 'screenshots', 'mobile');
    FileSystemHelper.ensureDir(screenshotDir);

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const platform = testInfo.tags.includes('@android') ? 'android' : 
                     testInfo.tags.includes('@ios') ? 'ios' : 'mobile';
    
    try {
      const context = testInfo.tags.includes('@android') ? androidContext :
                     testInfo.tags.includes('@ios') ? iosContext : mobileContext;
      
      if (context) {
        const pages = context.pages();
        if (pages.length > 0) {
          const screenshotPath = path.join(
            screenshotDir, 
            `${platform}-failure-${testInfo.title.replace(/[^a-z0-9]/gi, '_')}-${timestamp}.png`
          );
          await pages[0].screenshot({ path: screenshotPath, fullPage: true });
          Logger.error(`Mobile test failed. Screenshot saved: ${screenshotPath}`);
        }
      }
    } catch (error) {
      Logger.error(`Failed to capture mobile screenshot: ${(error as Error).message}`);
    }
  }

  Logger.info(`Mobile test completed: ${testInfo.title} - ${testInfo.status}`);
});

export { devices };

