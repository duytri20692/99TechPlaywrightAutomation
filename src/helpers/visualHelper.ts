import { Page, expect } from '@playwright/test';
import { TIMEOUTS, VISUAL } from '../resources/constants';

/**
 * Capture and compare visual snapshot of the page
 * @param page - Playwright page object
 * @param name - Name for the snapshot file
 * @param options - Visual comparison options
 */
export async function captureSnapshot(
  page: Page,
  name: string,
  options?: {
    maxDiffPixels?: number;
    maxDiffPixelRatio?: number;
    threshold?: number;
    fullPage?: boolean;
  }
) {
  try {
    // Ensure page is stable before capturing
    await page.waitForLoadState('load');
    
    // Wait for fonts and images to load
    await page.evaluate(() => document.fonts.ready).catch(() => {});
    await page.waitForTimeout(TIMEOUTS.ANIMATION);
    
    await expect(page).toHaveScreenshot(`${name}.png`, {
      maxDiffPixels: options?.maxDiffPixels,
      maxDiffPixelRatio: options?.maxDiffPixelRatio || VISUAL.MAX_DIFF_PERCENT / 100,
      threshold: options?.threshold || VISUAL.THRESHOLD,
      fullPage: options?.fullPage ?? false, // Default to viewport only
      animations: 'disabled', // Disable animations for consistent snapshots
      timeout: TIMEOUTS.EXTRA_LONG,
      mask: [] // No elements masked by default
    });
  } catch (error) {
    console.error(`Screenshot comparison failed for ${name}:`, error);
    throw error;
  }
}

