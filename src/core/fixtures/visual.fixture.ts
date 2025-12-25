import { test as base, Page, expect } from '@playwright/test';
import { Logger } from '../../utils/logger';
import { getTestTypesConfig } from '../../utils/configLoader';
import { FileSystemHelper } from '../../utils/fileSystemHelper';
import path from 'path';
import fs from 'fs';

// Load test types config for visual testing settings
const testTypesConfig = getTestTypesConfig();

interface VisualCompareOptions {
  maxDiffPixels?: number;
  maxDiffPixelRatio?: number;
  threshold?: number;
  animations?: 'allow' | 'disabled';
  caret?: 'hide' | 'initial';
  scale?: 'css' | 'device';
}

type VisualFixtures = {
  visualPage: Page;
  visualOptions: VisualCompareOptions;
  captureFullPage: (name: string, options?: VisualCompareOptions) => Promise<void>;
  captureElement: (selector: string, name: string, options?: VisualCompareOptions) => Promise<void>;
};

export const visualTest = base.extend<VisualFixtures>({
  // Visual-specific page with optimizations
  visualPage: async ({ page }, use) => {
    Logger.info('Setting up visual testing page');
    
    // Wait for page to be fully loaded and stable
    await page.waitForLoadState('networkidle');
    
    // Disable animations for consistent screenshots
    await page.addStyleTag({
      content: `
        *, *::before, *::after {
          animation-duration: 0s !important;
          animation-delay: 0s !important;
          transition-duration: 0s !important;
          transition-delay: 0s !important;
        }
      `
    });

    await use(page);
    Logger.info('Visual testing page cleanup complete');
  },

  // Visual comparison options from config
  visualOptions: async ({}, use) => {
    const options: VisualCompareOptions = {
      maxDiffPixelRatio: testTypesConfig.visual?.threshold || 0.1,
      threshold: 0.2,
      animations: 'disabled',
      caret: 'hide',
      scale: 'css'
    };
    
    Logger.info(`Visual options configured: threshold=${options.maxDiffPixelRatio}`);
    await use(options);
  },

  // Capture full page screenshot
  captureFullPage: async ({ visualPage, visualOptions }, use) => {
    const capture = async (name: string, options?: VisualCompareOptions) => {
      const mergedOptions = { ...visualOptions, ...options };
      
      Logger.info(`Capturing full page screenshot: ${name}`);
      
      // Ensure page is stable
      await visualPage.waitForLoadState('networkidle');
      await visualPage.waitForTimeout(500); // Allow any remaining animations
      
      await expect(visualPage).toHaveScreenshot(`${name}.png`, {
        fullPage: true,
        maxDiffPixels: mergedOptions.maxDiffPixels,
        maxDiffPixelRatio: mergedOptions.maxDiffPixelRatio,
        threshold: mergedOptions.threshold,
        animations: mergedOptions.animations,
        caret: mergedOptions.caret,
        scale: mergedOptions.scale
      });
      
      Logger.info(`Screenshot captured successfully: ${name}`);
    };
    
    await use(capture);
  },

  // Capture element screenshot
  captureElement: async ({ visualPage, visualOptions }, use) => {
    const capture = async (selector: string, name: string, options?: VisualCompareOptions) => {
      const mergedOptions = { ...visualOptions, ...options };
      
      Logger.info(`Capturing element screenshot: ${selector} as ${name}`);
      
      const element = visualPage.locator(selector);
      await element.waitFor({ state: 'visible' });
      await element.scrollIntoViewIfNeeded();
      await visualPage.waitForTimeout(300);
      
      await expect(element).toHaveScreenshot(`${name}.png`, {
        maxDiffPixels: mergedOptions.maxDiffPixels,
        maxDiffPixelRatio: mergedOptions.maxDiffPixelRatio,
        threshold: mergedOptions.threshold,
        animations: mergedOptions.animations,
        caret: mergedOptions.caret,
        scale: mergedOptions.scale
      });
      
      Logger.info(`Element screenshot captured successfully: ${name}`);
    };
    
    await use(capture);
  }
});

// Visual test hooks
visualTest.beforeEach(async ({ visualPage }, testInfo) => {
  Logger.info(`Starting visual test: ${testInfo.title}`);
  
  // Create snapshots directory if it doesn't exist
  const snapshotDir = path.join(path.dirname(testInfo.file), `${path.basename(testInfo.file)}-snapshots`);
  FileSystemHelper.ensureDir(snapshotDir);
});

visualTest.afterEach(async ({ visualPage }, testInfo) => {
  if (testInfo.status === 'failed') {
    const diffDir = path.join(process.cwd(), 'reports', 'visual-diffs');
    FileSystemHelper.ensureDir(diffDir);

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const diffPath = path.join(
      diffDir,
      `visual-diff-${testInfo.title.replace(/[^a-z0-9]/gi, '_')}-${timestamp}.png`
    );

    try {
      await visualPage.screenshot({ path: diffPath, fullPage: true });
      Logger.error(`Visual test failed. Diff saved: ${diffPath}`);
    } catch (error) {
      Logger.error(`Failed to save visual diff: ${(error as Error).message}`);
    }
  }

  Logger.info(`Visual test completed: ${testInfo.title} - ${testInfo.status}`);
});

// Helper function for updating snapshots
export async function updateSnapshot(page: Page, name: string): Promise<void> {
  Logger.info(`Updating snapshot: ${name}`);
  await page.screenshot({ path: `${name}.png`, fullPage: true });
}

