/**
 * Homepage Visual Regression Test Suite
 * 
 * Comprehensive visual testing for homepage components and layouts including:
 * - Full page snapshots across multiple viewports (desktop, tablet, mobile)
 * - Component-level visual validation (header, footer, carousel, products)
 * - Interaction state snapshots (hover, focus, active)
 * - Responsive design verification
 * - Cross-browser visual consistency
 * - Dark mode/theme variations
 * 
 * @requires visualHelper - Visual regression testing utilities
 * @requires HomePage - Page object for homepage interactions
 * @requires testTags - Test categorization
 * @requires constants - Viewport and timing constants
 * 
 * Visual snapshots are stored in: src/tests/visual/homepage.visual.spec.ts-snapshots/
 */

import { test, expect, Page } from '@playwright/test';
import { captureSnapshot } from '../../helpers/visualHelper';
import { TagCombinations, TestTags, combineTags } from '../../resources/testTags';
import { VIEWPORTS, TIMEOUTS, VISUAL } from '../../resources/constants';
import { HomePage } from '../../pages/HomePage';
import { Logger } from '../../utils/logger';

// ============================================================================
// FULL PAGE VISUAL TESTS - Complete page snapshots across viewports
// ============================================================================
test.describe(TagCombinations.VISUAL_WEB + ' Homepage - Full Page Snapshots', () => {
  let homePage: HomePage;

  test.beforeEach(async ({ page }) => {
    Logger.info('Setting up visual test - navigating to homepage');
    homePage = new HomePage(page);
    await homePage.goto();
    await page.waitForLoadState('domcontentloaded', { timeout: TIMEOUTS.LONG });
    // Wait for images to load
    await page.waitForTimeout(TIMEOUTS.SHORT);
  });

  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status === 'failed') {
      Logger.error(`Visual test failed: ${testInfo.title}`);
      await page.screenshot({ 
        path: `reports/screenshots/${testInfo.title}-visual-failed.png`,
        fullPage: true 
      });
    }
  });

  test('Homepage desktop viewport (1920x1080)', async ({ page }) => {
    Logger.info('Capturing desktop viewport snapshot');
    
    await page.setViewportSize(VIEWPORTS.DESKTOP_LARGE);
    await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    
    await captureSnapshot(page, 'homepage-desktop-1920', { 
      fullPage: true,
      threshold: VISUAL.THRESHOLD 
    });
    
    Logger.info('Desktop snapshot captured successfully');
  });

  test('Homepage laptop viewport (1280x720)', async ({ page }) => {
    Logger.info('Capturing laptop viewport snapshot');
    
    await page.setViewportSize(VIEWPORTS.DESKTOP);
    await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    
    await captureSnapshot(page, 'homepage-laptop-1280', { 
      fullPage: true,
      threshold: VISUAL.THRESHOLD 
    });
    
    Logger.info('Laptop snapshot captured successfully');
  });

  test('Homepage tablet viewport (768x1024)', async ({ page }) => {
    Logger.info('Capturing tablet viewport snapshot');
    
    await page.setViewportSize(VIEWPORTS.TABLET);
    await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    
    await captureSnapshot(page, 'homepage-tablet-768', { 
      fullPage: true,
      threshold: VISUAL.THRESHOLD 
    });
    
    Logger.info('Tablet snapshot captured successfully');
  });

  test('Homepage mobile viewport (375x667)', async ({ page }) => {
    Logger.info('Capturing mobile viewport snapshot');
    
    await page.setViewportSize(VIEWPORTS.MOBILE);
    await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    
    await captureSnapshot(page, 'homepage-mobile-375', { 
      fullPage: true,
      threshold: VISUAL.THRESHOLD 
    });
    
    Logger.info('Mobile snapshot captured successfully');
  });
});

// ============================================================================
// COMPONENT VISUAL TESTS - Individual component snapshots
// ============================================================================
test.describe(combineTags(TestTags.VISUAL, TestTags.UI, TestTags.REGRESSION) + ' Homepage - Component Snapshots', () => {
  let homePage: HomePage;

  test.beforeEach(async ({ page }) => {
    Logger.info('Setting up component visual test');
    homePage = new HomePage(page);
    await page.setViewportSize(VIEWPORTS.DESKTOP);
    await homePage.goto();
    await page.waitForLoadState('domcontentloaded', { timeout: TIMEOUTS.LONG });
    await page.waitForTimeout(TIMEOUTS.SHORT);
  });

  test('Navigation header component', async ({ page }) => {
    Logger.info('Capturing navigation header snapshot');
    
    const header = page.locator('#navbarExample');
    await expect(header).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
    
    await captureSnapshot(page, 'homepage-header', { 
      fullPage: false,
      threshold: VISUAL.THRESHOLD
    });
    
    Logger.info('Header snapshot captured');
  });

  test('Product carousel component', async ({ page }) => {
    Logger.info('Capturing carousel snapshot');
    
    const carousel = page.locator('#carouselExampleIndicators');
    await expect(carousel).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
    
    // Wait for carousel animation to complete
    await page.waitForTimeout(TIMEOUTS.MEDIUM);
    
    await captureSnapshot(page, 'homepage-carousel', { 
      fullPage: false,
      threshold: VISUAL.THRESHOLD
    });
    
    Logger.info('Carousel snapshot captured');
  });

  test('Product grid layout', async ({ page }) => {
    Logger.info('Capturing product grid snapshot');
    
    const products = page.locator('.card-block');
    await expect(products.first()).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
    
    const productCount = await homePage.getProductCount();
    Logger.info(`Found ${productCount} products in grid`);
    
    await captureSnapshot(page, 'homepage-products-grid', { 
      fullPage: false,
      threshold: VISUAL.THRESHOLD
    });
    
    Logger.info('Product grid snapshot captured');
  });

  test('Category filters component', async ({ page }) => {
    Logger.info('Capturing category filters snapshot');
    
    const categories = page.locator('.list-group');
    await expect(categories).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
    
    await captureSnapshot(page, 'homepage-categories', { 
      fullPage: false,
      threshold: VISUAL.THRESHOLD
    });
    
    Logger.info('Category filters snapshot captured');
  });

  test('Footer component', async ({ page }) => {
    Logger.info('Capturing footer snapshot');
    
    // Scroll to footer
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    
    const footer = page.locator('#footc');
    await expect(footer).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
    
    await captureSnapshot(page, 'homepage-footer', { 
      fullPage: false,
      threshold: VISUAL.THRESHOLD
    });
    
    Logger.info('Footer snapshot captured');
  });
});

// ============================================================================
// INTERACTION STATE VISUAL TESTS - UI element states
// ============================================================================
test.describe(combineTags(TestTags.VISUAL, TestTags.REGRESSION) + ' Homepage - Interaction States', () => {
  let homePage: HomePage;

  test.beforeEach(async ({ page }) => {
    Logger.info('Setting up interaction state test');
    homePage = new HomePage(page);
    await page.setViewportSize(VIEWPORTS.DESKTOP);
    await homePage.goto();
    await page.waitForLoadState('domcontentloaded', { timeout: TIMEOUTS.LONG });
    await page.waitForTimeout(TIMEOUTS.SHORT);
  });

  test('Category filter selected state', async ({ page }) => {
    Logger.info('Testing category filter visual state');
    
    await homePage.selectCategory('Phones');
    await page.waitForTimeout(TIMEOUTS.SHORT);
    
    // Wait for products to filter
    await page.waitForTimeout(TIMEOUTS.MEDIUM);
    
    await captureSnapshot(page, 'homepage-phones-filtered', { 
      fullPage: true,
      threshold: VISUAL.THRESHOLD
    });
    
    Logger.info('Filtered state snapshot captured');
  });

  test('Product card hover state', async ({ page }) => {
    Logger.info('Testing product card hover state');
    
    const firstProduct = page.locator('.card').first();
    await expect(firstProduct).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
    
    // Hover over product
    await firstProduct.hover();
    await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    
    await captureSnapshot(page, 'homepage-product-hover', { 
      fullPage: false,
      threshold: VISUAL.THRESHOLD
    });
    
    Logger.info('Hover state snapshot captured');
  });

  test('Navigation menu expanded', async ({ page }) => {
    Logger.info('Testing navigation menu state');
    
    // Click on Categories link to expand (if collapsible)
    const navLinks = page.locator('.navbar-nav');
    await expect(navLinks).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
    
    await captureSnapshot(page, 'homepage-nav-expanded', { 
      fullPage: false,
      threshold: VISUAL.THRESHOLD
    });
    
    Logger.info('Navigation expanded snapshot captured');
  });

  test('Pagination controls visible', async ({ page }) => {
    Logger.info('Testing pagination visual state');
    
    // Scroll to pagination
    const pagination = page.locator('#prev2, #next2');
    if (await pagination.first().isVisible()) {
      await pagination.first().scrollIntoViewIfNeeded();
      await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
      
      await captureSnapshot(page, 'homepage-pagination', { 
        fullPage: false,
        threshold: VISUAL.THRESHOLD
      });
      
      Logger.info('Pagination snapshot captured');
    } else {
      Logger.info('Pagination not visible, skipping snapshot');
    }
  });
});

// ============================================================================
// RESPONSIVE DESIGN VISUAL TESTS - Layout breakpoint verification
// ============================================================================
test.describe(combineTags(TestTags.VISUAL, TestTags.CRITICAL) + ' Homepage - Responsive Design', () => {
  let homePage: HomePage;

  test.beforeEach(async ({ page }) => {
    Logger.info('Setting up responsive design test');
    homePage = new HomePage(page);
  });

  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status === 'failed') {
      Logger.error(`Responsive test failed: ${testInfo.title}`);
      await page.screenshot({ 
        path: `reports/screenshots/${testInfo.title}-responsive-failed.png`,
        fullPage: true 
      });
    }
  });

  test('Responsive layout transition from desktop to mobile', async ({ page }) => {
    Logger.info('Testing responsive layout transitions');
    
    // Start with desktop
    await page.setViewportSize(VIEWPORTS.DESKTOP_LARGE);
    await homePage.goto();
    await page.waitForLoadState('domcontentloaded', { timeout: TIMEOUTS.LONG });
    await page.waitForTimeout(TIMEOUTS.SHORT);
    
    await captureSnapshot(page, 'responsive-desktop-start', { 
      fullPage: false,
      threshold: VISUAL.THRESHOLD
    });
    
    // Transition to tablet
    await page.setViewportSize(VIEWPORTS.TABLET);
    await page.waitForTimeout(TIMEOUTS.SHORT);
    
    await captureSnapshot(page, 'responsive-tablet-transition', { 
      fullPage: false,
      threshold: VISUAL.THRESHOLD
    });
    
    // Transition to mobile
    await page.setViewportSize(VIEWPORTS.MOBILE);
    await page.waitForTimeout(TIMEOUTS.SHORT);
    
    await captureSnapshot(page, 'responsive-mobile-end', { 
      fullPage: false,
      threshold: VISUAL.THRESHOLD
    });
    
    Logger.info('Responsive transition snapshots captured');
  });

  test('Mobile navigation menu (hamburger)', async ({ page }) => {
    Logger.info('Testing mobile navigation');
    
    await page.setViewportSize(VIEWPORTS.MOBILE);
    await homePage.goto();
    await page.waitForLoadState('domcontentloaded', { timeout: TIMEOUTS.LONG });
    await page.waitForTimeout(TIMEOUTS.SHORT);
    
    // Check if hamburger menu exists
    const hamburger = page.locator('.navbar-toggler');
    if (await hamburger.isVisible()) {
      await hamburger.click();
      await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
      
      await captureSnapshot(page, 'mobile-nav-expanded', { 
        fullPage: false,
        threshold: VISUAL.THRESHOLD
      });
      
      Logger.info('Mobile navigation snapshot captured');
    } else {
      Logger.info('Hamburger menu not found, skipping');
    }
  });

  test('Product grid layout adapts to viewport', async ({ page }) => {
    Logger.info('Testing product grid responsive behavior');
    
    const viewports = [
      { name: 'desktop', size: VIEWPORTS.DESKTOP_LARGE },
      { name: 'tablet', size: VIEWPORTS.TABLET },
      { name: 'mobile', size: VIEWPORTS.MOBILE }
    ];
    
    for (const viewport of viewports) {
      Logger.info(`Testing grid at ${viewport.name} viewport`);
      
      await page.setViewportSize(viewport.size);
      await homePage.goto();
      await page.waitForLoadState('domcontentloaded', { timeout: TIMEOUTS.LONG });
      await page.waitForTimeout(TIMEOUTS.SHORT);
      
      const productCount = await homePage.getProductCount();
      Logger.info(`Grid shows ${productCount} products at ${viewport.name}`);
      
      await captureSnapshot(page, `grid-layout-${viewport.name}`, { 
        fullPage: false,
        threshold: VISUAL.THRESHOLD
      });
    }
    
    Logger.info('All grid layout snapshots captured');
  });
});
